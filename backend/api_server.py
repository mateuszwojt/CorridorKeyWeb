#!/usr/bin/env python3
"""
Corridor Key API Server
Bridges the Python CLI backend with the Next.js web frontend
"""

import asyncio
import json
import logging
import os
import sys
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Any

import fastapi
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, Field
import uvicorn

# Add the project root to Python path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

# Import Corridor Key modules
try:
    from backend.service import CorridorKeyService
except ImportError as e:
    print(f"Error importing Corridor Key modules: {e}")
    print("Make sure you're running this from the project root")
    sys.exit(1)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app with camelCase response
app = FastAPI(
    title="Corridor Key API",
    description="API for Corridor Key AI green screen keyer",
    version="1.0.0"
)

# Configure response model to use by_alias for camelCase
class CamelCaseJSONResponse(JSONResponse):
    def render(self, content) -> bytes:
        return super().render(
            jsonable_encoder(content, by_alias=True)
        )

app.router.default_response_class = CamelCaseJSONResponse

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Global state
corridor_service: Optional[CorridorKeyService] = None
active_connections: List[WebSocket] = []
processing_jobs: Dict[str, Dict[str, Any]] = {}
project_clips_cache: Dict[str, List] = {}  # project_path -> clips mapping

# Pydantic models
class ProjectCreate(BaseModel):
    name: str

class InferenceParams(BaseModel):
    model: str = "sam2-large"
    refinement_steps: int = 5
    detail_threshold: float = 0.5
    tracker_model: str = "xmem"
    output_format: str = "prores4444"
    color_space: str = "srgb"
    preserve_alpha: bool = False
    in_out_range: Optional[Dict[str, int]] = None

class ProcessingStart(BaseModel):
    clip_id: str
    params: InferenceParams

class ExportRequest(BaseModel):
    clip_id: str
    format: str
    options: Dict[str, Any]

class ClipEntry(BaseModel):
    id: str
    name: str
    type: str
    frames: int
    status: str
    thumbnail: Optional[str] = None
    input_path: Optional[str] = Field(None, alias="inputPath")
    output_path: Optional[str] = Field(None, alias="outputPath")
    metadata: Optional[Dict[str, Any]] = None
    created_at: str = Field(alias="createdAt")
    updated_at: str = Field(alias="updatedAt")
    
    class Config:
        populate_by_name = True

class Project(BaseModel):
    id: str
    name: str
    folder_name: str = Field(alias="folderName")  # Actual folder name for routing
    clips: List[ClipEntry]
    settings: InferenceParams
    created_at: str = Field(alias="createdAt")
    updated_at: str = Field(alias="updatedAt")
    
    class Config:
        populate_by_name = True

class GPUInfo(BaseModel):
    gpu: str
    vram_total: int
    vram_used: int
    vram_free: int
    utilization: float
    temperature: Optional[float] = None

class ProcessingJob(BaseModel):
    id: str
    clip_id: str
    status: str
    progress: int
    current_frame: int
    total_frames: int
    elapsed_time: int
    eta: int
    error: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None

# WebSocket connection manager
async def connect_websocket(websocket: WebSocket):
    """Accept and store WebSocket connection"""
    await websocket.accept()
    active_connections.append(websocket)
    logger.info(f"WebSocket connected. Total connections: {len(active_connections)}")
    
    try:
        # Send initial GPU info
        gpu_info = get_gpu_info()
        await websocket.send_json({
            "type": "gpu.update",
            "data": gpu_info.dict()
        })
        
        # Keep connection alive
        while True:
            try:
                await websocket.receive_text()
                await asyncio.sleep(1)
            except WebSocketDisconnect:
                break
    except WebSocketDisconnect:
        pass
    finally:
        active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(active_connections)}")

async def broadcast_message(message: dict):
    """Broadcast message to all connected WebSocket clients"""
    if active_connections:
        for connection in active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error sending WebSocket message: {e}")

def get_gpu_info() -> GPUInfo:
    """Get GPU information"""
    try:
        if corridor_service:
            vram = corridor_service.get_vram_info()
            if vram:
                return GPUInfo(
                    gpu=vram.get("name", "GPU"),
                    vram_total=int(vram.get("total", 0)),
                    vram_used=int(vram.get("allocated", 0)),
                    vram_free=int(vram.get("free", 0)),
                    utilization=0.0  # Would need GPU utilization monitoring
                )
        
        # Fallback for CPU or when service not ready
        device = corridor_service._device if corridor_service else "cpu"
        gpu_name = "Apple MPS" if device == "mps" else "CUDA GPU" if device == "cuda" else "CPU"
        
        return GPUInfo(
            gpu=gpu_name,
            vram_total=0,
            vram_used=0,
            vram_free=0,
            utilization=0.0
        )
    except Exception as e:
        logger.error(f"Error getting GPU info: {e}")
        return GPUInfo(
            gpu="Unknown",
            vram_total=0,
            vram_used=0,
            vram_free=0,
            utilization=0.0
        )

def clip_to_api_model(clip, project_path: str) -> ClipEntry:
    """Convert backend ClipEntry to API ClipEntry model"""
    from backend.clip_state import ClipState
    
    # Map ClipState to API status
    state_map = {
        ClipState.EXTRACTING: "extracting",
        ClipState.RAW: "raw",
        ClipState.MASKED: "masked",
        ClipState.READY: "ready",
        ClipState.COMPLETE: "complete",
        ClipState.ERROR: "error"
    }
    
    return ClipEntry(
        id=clip.root_path,  # Use root_path as unique ID
        name=clip.name,
        type="video" if clip.input_asset.asset_type == "video" else "sequence",
        frames=clip.input_asset.frame_count,
        status=state_map.get(clip.state, "unknown"),
        input_path=clip.input_asset.path,
        output_path=clip.output_dir if hasattr(clip, 'output_dir') else None,
        metadata={
            "state": clip.state.value,
            "has_alpha": clip.alpha_asset is not None
        },
        created_at=datetime.now().isoformat(),
        updated_at=datetime.now().isoformat()
    )

def project_to_api_model(project_path: str, clips: List) -> Project:
    """Convert project directory to API Project model"""
    from backend.project import read_project_json, get_display_name
    import os
    
    project_data = read_project_json(project_path) or {}
    
    return Project(
        id=project_path,
        name=get_display_name(project_path),
        folder_name=os.path.basename(project_path),
        clips=[clip_to_api_model(c, project_path) for c in clips],
        settings=InferenceParams(),
        created_at=project_data.get("created", datetime.now().isoformat()),
        updated_at=datetime.now().isoformat()
    )

# API Routes
@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Corridor Key API Server", "version": "1.0.0"}

@app.post("/api/projects")
async def create_project(project: ProjectCreate):
    """Create a new project"""
    try:
        from backend.project import create_project as create_project_backend
        
        # Create empty project with display name
        # Note: We'll create a placeholder structure since create_project requires video files
        # In real usage, projects are created when uploading first clip
        from backend.project import projects_root, write_project_json
        import os
        
        root = projects_root()
        timestamp = datetime.now().strftime("%y%m%d_%H%M%S")
        folder_name = f"{timestamp}_{project.name.replace(' ', '_')}"
        project_path = os.path.join(root, folder_name)
        clips_dir = os.path.join(project_path, "clips")
        os.makedirs(clips_dir, exist_ok=True)
        
        write_project_json(project_path, {
            "version": 2,
            "created": datetime.now().isoformat(),
            "display_name": project.name,
            "clips": []
        })
        
        new_project = project_to_api_model(project_path, [])
        logger.info(f"Created project: {project.name} at {project_path}")
        return new_project
    except Exception as e:
        logger.error(f"Error creating project: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def resolve_project_path(project_name_or_path: str) -> str:
    """Resolve a project name or path to a full project path"""
    from backend.project import projects_root
    import os
    
    # If it's already a full path that exists, return it
    if os.path.exists(project_name_or_path):
        return project_name_or_path
    
    # Otherwise, treat it as a project name and resolve it
    root = projects_root()
    project_path = os.path.join(root, project_name_or_path)
    
    if not os.path.exists(project_path):
        raise HTTPException(status_code=404, detail=f"Project not found: {project_name_or_path}")
    
    return project_path

@app.get("/api/projects")
async def list_projects():
    """List all projects"""
    try:
        if not corridor_service:
            raise HTTPException(status_code=503, detail="Service not initialized")
            
        from backend.project import projects_root, get_clip_dirs
        import os
        
        root = projects_root()
        if not os.path.exists(root):
            return []
        
        projects = []
        for item in os.listdir(root):
            project_path = os.path.join(root, item)
            if os.path.isdir(project_path) and not item.startswith("."):
                try:
                    # scan_clips handles v2 project structure automatically
                    clips = corridor_service.scan_clips(project_path, allow_standalone_videos=True)
                    
                    project = project_to_api_model(project_path, clips)
                    projects.append(project)
                    
                    # Cache for later use
                    project_clips_cache[project_path] = clips
                except Exception as e:
                    logger.warning(f"Failed to scan project {item}: {e}")
        
        return projects
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error listing projects: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/projects/{project_name}")
async def get_project(project_name: str):
    """Get a specific project by name or path"""
    try:
        if not corridor_service:
            raise HTTPException(status_code=503, detail="Service not initialized")
            
        from backend.project import get_clip_dirs
        
        # Resolve project name to full path
        project_path = resolve_project_path(project_name)
        
        # Scan clips in project - scan_clips handles v2 project structure
        clips = corridor_service.scan_clips(project_path, allow_standalone_videos=True)
        
        project_clips_cache[project_path] = clips
        return project_to_api_model(project_path, clips)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting project: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.patch("/api/projects/{project_name}")
async def update_project(project_name: str, updates: dict):
    """Update a project"""
    try:
        from backend.project import set_display_name, read_project_json, write_project_json
        
        # Resolve project name to full path
        project_path = resolve_project_path(project_name)
        
        if "name" in updates:
            set_display_name(project_path, updates["name"])
        
        # Reload and return updated project
        clips = project_clips_cache.get(project_path, [])
        project = project_to_api_model(project_path, clips)
        logger.info(f"Updated project {project_path}")
        return project
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating project: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/clips/upload")
async def upload_clip(
    file: UploadFile = File(...), 
    project_id: Optional[str] = Form(None)
):
    """Upload a video/image file"""
    try:
        if not corridor_service:
            raise HTTPException(status_code=503, detail="Service not initialized")
            
        from backend.project import add_clips_to_project, create_project as create_project_backend, projects_root
        from backend.clip_state import ClipState
        from backend.job_queue import GPUJob, JobType
        import os
        import shutil
        
        # Save uploaded file temporarily
        temp_dir = Path("temp_uploads")
        temp_dir.mkdir(exist_ok=True)
        temp_file = temp_dir / file.filename
        
        with open(temp_file, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        logger.info(f"Uploaded file: {file.filename} ({temp_file})")
        
        # Determine project path
        if project_id:
            # Resolve project name/path to full path and add clip to existing project
            project_path = resolve_project_path(project_id)
            logger.info(f"Adding clip to existing project: {project_path}")
            add_clips_to_project(project_path, [str(temp_file)], copy_source=True)
        else:
            # Create new project
            logger.info("Creating new project for uploaded clip")
            project_path = create_project_backend(
                str(temp_file),
                copy_source=True,
                display_name=os.path.splitext(file.filename)[0]
            )
        
        # Scan clips in the project
        clips = corridor_service.scan_clips(project_path, allow_standalone_videos=True)
        
        project_clips_cache[project_path] = clips
        
        # Find the newly added clip
        new_clip = clips[-1] if clips else None
        
        if new_clip:
            logger.info(f"New clip detected: {new_clip.name}, state={new_clip.state}, input_type={new_clip.input_asset.asset_type if new_clip.input_asset else 'None'}")
            
            clip_model = clip_to_api_model(new_clip, project_path)
            
            # Check if clip needs frame extraction (video file)
            if new_clip.input_asset and new_clip.input_asset.asset_type == "video":
                if new_clip.state == ClipState.EXTRACTING:
                    logger.info(f"Starting frame extraction for {new_clip.name}")
                    # Start extraction job in background
                    asyncio.create_task(extract_video_frames(new_clip))
                else:
                    logger.info(f"Clip {new_clip.name} has video input but state is {new_clip.state}, not EXTRACTING")
            else:
                logger.info(f"Clip {new_clip.name} does not need extraction (not a video or no input asset)")
            
            # Broadcast update
            await broadcast_message({
                "type": "clip.update",
                "data": clip_model.dict()
            })
            
            # Clean up temp file
            try:
                os.remove(temp_file)
            except:
                pass
            
            return clip_model
        else:
            raise HTTPException(status_code=500, detail="Failed to create clip")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading file: {e}")
        raise HTTPException(status_code=500, detail=str(e))

async def extract_video_frames(clip):
    """Extract video frames in background"""
    from backend.ffmpeg_tools import extract_frames, probe_video, find_ffmpeg
    from backend.clip_state import ClipState
    import os
    import threading
    
    try:
        if not find_ffmpeg():
            logger.error(f"FFmpeg not available for extraction of {clip.name}")
            return
        
        # Determine output directory
        frames_dir = os.path.join(clip.root_path, "Frames")
        os.makedirs(frames_dir, exist_ok=True)
        
        # Get video info
        video_info = probe_video(clip.input_asset.path)
        total_frames = video_info.get("frame_count", 0)
        
        logger.info(f"Extracting {total_frames} frames from {clip.name}")
        
        # Get event loop for thread-safe async calls
        loop = asyncio.get_event_loop()
        
        # Progress callback (called from thread, needs thread-safe async call)
        def on_progress(current: int, total: int):
            # Schedule coroutine from thread
            asyncio.run_coroutine_threadsafe(
                broadcast_message({
                    "type": "extraction.progress",
                    "data": {
                        "clip_id": clip.root_path,
                        "clip_name": clip.name,
                        "current_frame": current,
                        "total_frames": total,
                        "progress": int((current / total) * 100) if total > 0 else 0
                    }
                }),
                loop
            )
        
        # Run extraction in thread pool to avoid blocking
        frames_extracted = await loop.run_in_executor(
            None,
            lambda: extract_frames(
                clip.input_asset.path,
                frames_dir,
                pattern="frame_%06d.png",
                on_progress=on_progress,
                cancel_event=None,  # Add missing parameter
                total_frames=total_frames
            )
        )
        
        logger.info(f"Extracted {frames_extracted} frames for {clip.name}")
        
        # Update clip state
        clip.find_assets()
        
        # Broadcast completion
        await broadcast_message({
            "type": "extraction.completed",
            "data": {
                "clip_id": clip.root_path,
                "clip_name": clip.name,
                "frames_extracted": frames_extracted
            }
        })
        
    except Exception as e:
        logger.error(f"Frame extraction failed for {clip.name}: {e}", exc_info=True)
        await broadcast_message({
            "type": "extraction.error",
            "data": {
                "clip_id": clip.root_path,
                "clip_name": clip.name,
                "error": str(e)
            }
        })

@app.get("/api/clips/{clip_id}")
async def get_clip(clip_id: str):
    """Get a specific clip (clip_id is the clip root_path)"""
    try:
        if not corridor_service:
            raise HTTPException(status_code=503, detail="Service not initialized")
            
        import os
        
        # Search in cache
        for project_path, clips in project_clips_cache.items():
            for clip in clips:
                if clip.root_path == clip_id:
                    return clip_to_api_model(clip, project_path)
        
        # If not in cache, try scanning parent directory
        if os.path.exists(clip_id):
            parent = os.path.dirname(clip_id)
            clips = corridor_service.scan_clips(parent, allow_standalone_videos=True)
            for clip in clips:
                if clip.root_path == clip_id:
                    return clip_to_api_model(clip, parent)
        
        raise HTTPException(status_code=404, detail="Clip not found")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting clip: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/clips/{clip_id}/thumbnail")
async def get_clip_thumbnail(clip_id: str):
    """Get clip thumbnail"""
    try:
        # Return a placeholder thumbnail
        thumbnail_path = Path("placeholder.jpg")
        if not thumbnail_path.exists():
            # Create a simple placeholder
            try:
                from PIL import Image
                img = Image.new('RGB', (320, 180), color='#2A2910')
                img.save(thumbnail_path)
            except ImportError:
                logger.warning("PIL not available, skipping thumbnail generation")
                raise HTTPException(status_code=404, detail="Thumbnail not available")
        
        return FileResponse(thumbnail_path)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting thumbnail: {e}")
        raise HTTPException(status_code=404, detail="Thumbnail not found")

@app.post("/api/processing/start")
async def start_processing(request: ProcessingStart):
    """Start processing a clip"""
    try:
        from backend.service import InferenceParams as BackendInferenceParams
        from backend.job_queue import GPUJob
        
        # Find the clip
        clip = None
        for project_path, clips in project_clips_cache.items():
            for c in clips:
                if c.root_path == request.clip_id:
                    clip = c
                    break
            if clip:
                break
        
        if not clip:
            raise HTTPException(status_code=404, detail="Clip not found")
        
        job_id = str(uuid.uuid4())
        job = ProcessingJob(
            id=job_id,
            clip_id=request.clip_id,
            status="processing",
            progress=0,
            current_frame=0,
            total_frames=clip.input_asset.frame_count,
            elapsed_time=0,
            eta=0,
            started_at=datetime.now().isoformat()
        )
        
        processing_jobs[job_id] = job.dict()
        
        # Start background processing with real inference
        asyncio.create_task(run_real_inference(job_id, clip, request.params))
        
        logger.info(f"Started processing job {job_id} for clip {request.clip_id}")
        return job
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error starting processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/processing/{job_id}/stop")
async def stop_processing(job_id: str):
    """Stop a processing job"""
    try:
        if job_id in processing_jobs:
            processing_jobs[job_id]["status"] = "cancelled"
            await broadcast_message({
                "type": "job.update",
                "data": processing_jobs[job_id]
            })
            logger.info(f"Stopped processing job {job_id}")
        return {"message": "Job stopped"}
    except Exception as e:
        logger.error(f"Error stopping processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/processing/{job_id}")
async def get_processing_job(job_id: str):
    """Get processing job status"""
    try:
        if job_id in processing_jobs:
            return processing_jobs[job_id]
        else:
            raise HTTPException(status_code=404, detail="Job not found")
    except Exception as e:
        logger.error(f"Error getting job: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/system/gpu")
async def get_system_gpu():
    """Get GPU information"""
    try:
        return get_gpu_info()
    except Exception as e:
        logger.error(f"Error getting GPU info: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/system/status")
async def get_system_status():
    """Get system status"""
    try:
        return {
            "status": "ready",
            "active_jobs": len([j for j in processing_jobs.values() if j["status"] == "processing"]),
            "queued_jobs": len([j for j in processing_jobs.values() if j["status"] == "queued"])
        }
    except Exception as e:
        logger.error(f"Error getting system status: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/export")
async def export_clip(request: ExportRequest):
    """Export a clip"""
    try:
        from backend.ffmpeg_tools import stitch_video, read_video_metadata, find_ffmpeg, find_ffprobe
        
        # Check FFmpeg availability
        if not find_ffmpeg() or not find_ffprobe():
            raise HTTPException(status_code=500, detail="FFmpeg not available. Please install FFmpeg.")
        
        # Find the clip
        clip = None
        project_path = None
        for proj_path, clips in project_clips_cache.items():
            for c in clips:
                if c.root_path == request.clip_id:
                    clip = c
                    project_path = proj_path
                    break
            if clip:
                break
        
        if not clip:
            raise HTTPException(status_code=404, detail="Clip not found")
        
        # Determine source directory based on format/options
        output_type = request.options.get("output_type", "comp")
        source_dir = os.path.join(clip.output_dir, output_type.capitalize())
        
        if not os.path.exists(source_dir) or not os.listdir(source_dir):
            raise HTTPException(status_code=400, detail=f"No {output_type} frames found for export")
        
        # Get video metadata for fps
        metadata = read_video_metadata(clip.root_path)
        fps = metadata.get("fps", 24.0) if metadata else 24.0
        
        # Create export directory
        exports_dir = os.path.join(clip.root_path, "_EXPORTS")
        os.makedirs(exports_dir, exist_ok=True)
        
        # Generate export filename
        export_id = datetime.now().strftime("%Y%m%d_%H%M%S")
        ext = ".mp4" if request.format == "mp4" else ".mov"
        output_filename = f"{clip.name}_{output_type}_{export_id}{ext}"
        output_path = os.path.join(exports_dir, output_filename)
        
        # Determine frame pattern
        frames = sorted(os.listdir(source_dir))
        if frames:
            first = frames[0]
            file_ext = os.path.splitext(first)[1]
            pattern = f"frame_%06d{file_ext}"
        else:
            raise HTTPException(status_code=400, detail="No frames found to export")
        
        # Stitch video
        stitch_video(
            in_dir=source_dir,
            out_path=output_path,
            fps=fps,
            pattern=pattern
        )
        
        export_info = {
            "export_id": export_id,
            "clip_id": request.clip_id,
            "name": output_filename,
            "format": request.format,
            "output_path": output_path,
            "size": os.path.getsize(output_path) if os.path.exists(output_path) else 0,
            "status": "completed",
            "created_at": datetime.now().isoformat()
        }
        
        logger.info(f"Exported clip {request.clip_id} to {output_path}")
        
        await broadcast_message({
            "type": "export.completed",
            "data": export_info
        })
        
        return export_info
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting clip: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/export/{export_id}/download")
async def download_export(export_id: str):
    """Download exported file"""
    try:
        # Return a placeholder file
        export_path = Path("exported_video.mp4")
        if not export_path.exists():
            export_path.write_text("Placeholder exported video")
        
        return FileResponse(export_path, filename=f"export_{export_id}.mp4")
    except Exception as e:
        logger.error(f"Error downloading export: {e}")
        raise HTTPException(status_code=404, detail="Export not found")

# Settings endpoints
class SettingsModel(BaseModel):
    processing: Dict[str, Any] = {}
    export: Dict[str, Any] = {}
    ui: Dict[str, Any] = {}
    advanced: Dict[str, Any] = {}

@app.get("/api/settings")
async def get_settings():
    """Get application settings"""
    try:
        settings_file = Path("settings.json")
        if settings_file.exists():
            with open(settings_file, 'r') as f:
                return json.load(f)
        
        # Return default settings
        return {
            "processing": {
                "gpu_acceleration": True,
                "max_concurrent_jobs": 1,
                "memory_limit": "16GB",
                "auto_save": True
            },
            "export": {
                "default_format": "prores4444",
                "quality": "high",
                "color_space": "srgb",
                "preserve_alpha": True
            },
            "ui": {
                "theme": "dark",
                "language": "en",
                "auto_hide_panels": False,
                "show_tooltips": True
            },
            "advanced": {
                "enable_debug_mode": False,
                "log_level": "info",
                "cache_size": "10GB",
                "temp_directory": str(Path("temp_uploads").absolute())
            }
        }
    except Exception as e:
        logger.error(f"Error getting settings: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/settings")
async def update_settings(settings: SettingsModel):
    """Update application settings"""
    try:
        settings_file = Path("settings.json")
        with open(settings_file, 'w') as f:
            json.dump(settings.dict(), f, indent=2)
        
        logger.info("Settings updated successfully")
        return {"message": "Settings saved successfully"}
    except Exception as e:
        logger.error(f"Error updating settings: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await connect_websocket(websocket)

async def run_real_inference(job_id: str, clip, params: InferenceParams):
    """Run actual inference processing with progress updates"""
    import time
    from backend.service import InferenceParams as BackendInferenceParams
    from backend.job_queue import GPUJob
    
    if not corridor_service:
        logger.error("Service not initialized")
        return
    
    start_time = time.time()
    
    try:
        # Create backend inference params
        backend_params = BackendInferenceParams(
            input_is_linear=False,
            despill_strength=1.0,
            auto_despeckle=True,
            despeckle_size=400,
            refiner_scale=1.0
        )
        
        # Create GPU job for cancellation support
        from backend.job_queue import JobType
        gpu_job = GPUJob(clip_name=clip.name, job_type=JobType.INFERENCE)
        
        def progress_callback(clip_name: str, current: int, total: int):
            """Progress callback for inference"""
            elapsed = int(time.time() - start_time)
            progress = int((current / total) * 100) if total > 0 else 0
            
            # Estimate ETA
            if current > 0:
                avg_time_per_frame = elapsed / current
                remaining_frames = total - current
                eta = int(avg_time_per_frame * remaining_frames)
            else:
                eta = 0
            
            processing_jobs[job_id].update({
                "progress": progress,
                "current_frame": current,
                "total_frames": total,
                "elapsed_time": elapsed,
                "eta": eta
            })
            
            # Broadcast update (run in event loop)
            asyncio.create_task(broadcast_message({
                "type": "job.update",
                "data": processing_jobs[job_id]
            }))
        
        # Run inference in thread pool to avoid blocking
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            None,
            lambda: corridor_service.run_inference(
                clip,
                backend_params,
                job=gpu_job,
                on_progress=progress_callback
            )
        )
        
        # Mark as completed
        if job_id in processing_jobs:
            processing_jobs[job_id].update({
                "status": "completed",
                "progress": 100,
                "completed_at": datetime.now().isoformat()
            })
            
            await broadcast_message({
                "type": "job.completed",
                "data": processing_jobs[job_id]
            })
            
            logger.info(f"Job {job_id} completed successfully")
            
    except Exception as e:
        logger.error(f"Error in inference processing: {e}", exc_info=True)
        if job_id in processing_jobs:
            processing_jobs[job_id].update({
                "status": "error",
                "error": str(e)
            })
            
            await broadcast_message({
                "type": "job.error",
                "data": processing_jobs[job_id]
            })

@app.on_event("startup")
async def startup_event():
    """Initialize service on startup"""
    global corridor_service
    logger.info("Initializing Corridor Key Service...")
    corridor_service = CorridorKeyService()
    corridor_service.detect_device()
    logger.info(f"Service initialized with device: {corridor_service._device}")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    global corridor_service
    if corridor_service:
        logger.info("Unloading engines...")
        corridor_service.unload_engines()

def main():
    """Main function to run the API server"""
    logger.info("Starting Corridor Key API Server...")
    logger.info("Server will be available at: http://localhost:8000")
    logger.info("WebSocket endpoint: ws://localhost:8000/api/ws")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )

if __name__ == "__main__":
    main()
