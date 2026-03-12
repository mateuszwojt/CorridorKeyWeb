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
from fastapi import FastAPI, HTTPException, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel
import uvicorn

# Add the project root to Python path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

# Import Corridor Key modules
try:
    from backend.service import CorridorKeyService
    from ui.widgets.io_tray_panel import ClipState
except ImportError as e:
    print(f"Error importing Corridor Key modules: {e}")
    print("Make sure you're running this from the project root")
    sys.exit(1)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Corridor Key API",
    description="API for Corridor Key AI green screen keyer",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state
corridor_service = None
active_connections: List[WebSocket] = []
processing_jobs: Dict[str, Dict[str, Any]] = {}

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
    input_path: Optional[str] = None
    output_path: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    created_at: str
    updated_at: str

class Project(BaseModel):
    id: str
    name: str
    clips: List[ClipEntry]
    settings: InferenceParams
    created_at: str
    updated_at: str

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
        # Try to get real GPU info from the service
        if corridor_service:
            # This would need to be implemented in the service
            return GPUInfo(
                gpu="Apple MPS" if sys.platform == "darwin" else "NVIDIA GPU",
                vram_total=24,  # GB
                vram_used=8,   # GB
                vram_free=16,   # GB
                utilization=45.0,
                temperature=65.0
            )
        else:
            return GPUInfo(
                gpu="Apple MPS" if sys.platform == "darwin" else "NVIDIA GPU",
                vram_total=24,
                vram_used=8,
                vram_free=16,
                utilization=45.0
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

def create_mock_project(name: str) -> Project:
    """Create a mock project for testing"""
    project_id = str(uuid.uuid4())
    now = datetime.now().isoformat()
    
    return Project(
        id=project_id,
        name=name,
        clips=[],
        settings=InferenceParams(),
        created_at=now,
        updated_at=now
    )

def create_mock_clip(name: str, file_path: str) -> ClipEntry:
    """Create a mock clip entry"""
    clip_id = str(uuid.uuid4())
    now = datetime.now().isoformat()
    
    return ClipEntry(
        id=clip_id,
        name=name,
        type="video",
        frames=1200,
        status="raw",
        input_path=file_path,
        created_at=now,
        updated_at=now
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
        new_project = create_mock_project(project.name)
        logger.info(f"Created project: {project.name}")
        return new_project
    except Exception as e:
        logger.error(f"Error creating project: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/projects")
async def list_projects():
    """List all projects"""
    try:
        # Return mock projects for now
        projects = [
            create_mock_project("Demo Project 1"),
            create_mock_project("Demo Project 2")
        ]
        return projects
    except Exception as e:
        logger.error(f"Error listing projects: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/projects/{project_id}")
async def get_project(project_id: str):
    """Get a specific project"""
    try:
        project = create_mock_project("Demo Project")
        project.id = project_id
        return project
    except Exception as e:
        logger.error(f"Error getting project: {e}")
        raise HTTPException(status_code=404, detail="Project not found")

@app.patch("/api/projects/{project_id}")
async def update_project(project_id: str, updates: dict):
    """Update a project"""
    try:
        project = create_mock_project("Updated Project")
        project.id = project_id
        if "name" in updates:
            project.name = updates["name"]
        logger.info(f"Updated project {project_id}")
        return project
    except Exception as e:
        logger.error(f"Error updating project: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/clips/upload")
async def upload_clip(file: UploadFile = File(...), project_id: str = "default"):
    """Upload a video/image file"""
    try:
        # Create uploads directory if it doesn't exist
        upload_dir = Path("uploads")
        upload_dir.mkdir(exist_ok=True)
        
        # Save uploaded file
        file_path = upload_dir / file.filename
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Create clip entry
        clip = create_mock_clip(file.filename, str(file_path))
        clip.status = "extracting"
        
        # Simulate processing
        await asyncio.sleep(2)
        clip.status = "ready"
        
        logger.info(f"Uploaded file: {file.filename}")
        
        # Broadcast update
        await broadcast_message({
            "type": "clip.update",
            "data": clip.dict()
        })
        
        return clip
    except Exception as e:
        logger.error(f"Error uploading file: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/clips/{clip_id}")
async def get_clip(clip_id: str):
    """Get a specific clip"""
    try:
        clip = create_mock_clip("Demo Clip", "demo.mp4")
        clip.id = clip_id
        clip.status = "ready"
        return clip
    except Exception as e:
        logger.error(f"Error getting clip: {e}")
        raise HTTPException(status_code=404, detail="Clip not found")

@app.get("/api/clips/{clip_id}/thumbnail")
async def get_clip_thumbnail(clip_id: str):
    """Get clip thumbnail"""
    try:
        # Return a placeholder thumbnail
        thumbnail_path = Path("placeholder.jpg")
        if not thumbnail_path.exists():
            # Create a simple placeholder
            from PIL import Image
            img = Image.new('RGB', (320, 180), color='#2A2910')
            img.save(thumbnail_path)
        
        return FileResponse(thumbnail_path)
    except Exception as e:
        logger.error(f"Error getting thumbnail: {e}")
        raise HTTPException(status_code=404, detail="Thumbnail not found")

@app.post("/api/processing/start")
async def start_processing(request: ProcessingStart):
    """Start processing a clip"""
    try:
        job_id = str(uuid.uuid4())
        job = ProcessingJob(
            id=job_id,
            clip_id=request.clip_id,
            status="processing",
            progress=0,
            current_frame=0,
            total_frames=1200,
            elapsed_time=0,
            eta=300,  # 5 minutes
            started_at=datetime.now().isoformat()
        )
        
        processing_jobs[job_id] = job.dict()
        
        # Start background processing simulation
        asyncio.create_task(simulate_processing(job_id))
        
        logger.info(f"Started processing job {job_id} for clip {request.clip_id}")
        return job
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
        export_id = str(uuid.uuid4())
        
        # Simulate export processing
        await asyncio.sleep(3)
        
        logger.info(f"Exported clip {request.clip_id} as {request.format}")
        return export_id
    except Exception as e:
        logger.error(f"Error exporting clip: {e}")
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

@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await connect_websocket(websocket)

async def simulate_processing(job_id: str):
    """Simulate video processing with progress updates"""
    try:
        total_frames = 1200
        # Faster simulation - update every 100ms instead of every frame
        for progress in range(0, 101, 5):
            if job_id not in processing_jobs:
                break
                
            progress_val = progress
            processing_jobs[job_id].update({
                "progress": progress_val,
                "current_frame": int((progress_val / 100) * total_frames),
                "elapsed_time": progress_val * 2,  # 2 seconds per 5% 
                "eta": max(0, (100 - progress_val) * 2)
            })
            
            # Broadcast update
            await broadcast_message({
                "type": "job.update",
                "data": processing_jobs[job_id]
            })
            
            await asyncio.sleep(0.1)  # Faster updates
        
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
            
    except Exception as e:
        logger.error(f"Error in processing simulation: {e}")
        if job_id in processing_jobs:
            processing_jobs[job_id].update({
                "status": "error",
                "error": str(e)
            })
            
            await broadcast_message({
                "type": "job.error",
                "data": processing_jobs[job_id]
            })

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
