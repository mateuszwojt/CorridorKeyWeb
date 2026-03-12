"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { DualViewer } from "@/components/viewer/DualViewer";
import { ParameterPanel } from "@/components/parameters/ParameterPanel";
import { IOTray } from "@/components/io/IOTray";
import { StatusBar } from "@/components/status/StatusBar";
import { WelcomeScreen } from "@/components/welcome/WelcomeScreen";
import { FileUpload } from "@/components/upload/FileUpload";
import { ExportOptions } from "@/components/export/ExportOptions";
import { Navigation } from "@/components/navigation/Navigation";
import { api, ClipEntry, Project } from "@/lib/api";
import { wsService, WebSocketEventHandler } from "@/lib/websocket";
import { useSession } from "@/lib/session";

export default function Home() {
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [clips, setClips] = useState<ClipEntry[]>([]);
  const [selectedClips, setSelectedClips] = useState<string[]>([]);
  const [hasClips, setHasClips] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(1200);
  const [elapsedTime, setElapsedTime] = useState("00:00");
  const [eta, setEta] = useState("00:00");
  const [gpuInfo, setGpuInfo] = useState({
    gpu: "RTX 4090",
    vramTotal: 24,
    vramUsed: 8,
    vramFree: 16,
    utilization: 45,
  });
  const { session, updateCurrentProject } = useSession();

  // Load session on mount
  useEffect(() => {
    const loadSessionData = () => {
      if (session.currentProject) {
        setCurrentProject(session.currentProject);
        setClips(session.currentProject.clips);
        setHasClips(session.currentProject.clips.length > 0);
      }
    };

    // Defer state updates to avoid cascading renders
    const timer = setTimeout(loadSessionData, 0);
    return () => clearTimeout(timer);
  }, [session]);

  const refreshClips = useCallback(async () => {
    if (currentProject) {
      try {
        const updatedProject = await api.getProject(currentProject.id);
        setClips(updatedProject.clips);
        setHasClips(updatedProject.clips.length > 0);
        updateCurrentProject(updatedProject);
      } catch (error) {
        console.error("Failed to refresh clips:", error);
      }
    }
  }, [currentProject, updateCurrentProject]);

  // WebSocket event handlers
  useEffect(() => {
    const handlers: WebSocketEventHandler = {
      onJobUpdate: (job) => {
        console.log("Job updated:", job);
        setProgress(job.progress);
        setCurrentFrame(job.currentFrame);
        setTotalFrames(job.totalFrames);
        setElapsedTime(
          `${Math.floor(job.elapsedTime / 60)}:${(job.elapsedTime % 60)
            .toString()
            .padStart(2, "0")}`
        );
        setEta(
          `${Math.floor(job.eta / 60)}:${(job.eta % 60)
            .toString()
            .padStart(2, "0")}`
        );
      },
      onJobCompleted: (job) => {
        console.log("Job completed:", job);
        setIsProcessing(false);
        refreshClips();
      },
      onGPUUpdate: (gpu) => {
        setGpuInfo(gpu);
      },
      onClipUpdate: (clip) => {
        setClips((prev) => prev.map((c) => (c.id === clip.id ? clip : c)));
      },
    };

    wsService.subscribe(handlers);

    return () => {
      wsService.unsubscribe(handlers);
    };
  }, [refreshClips]);

  const handleUploadComplete = (clip: ClipEntry) => {
    setClips((prev) => [...prev, clip]);
    setHasClips(true);
    setShowUpload(false);

    // Update project if exists
    if (currentProject) {
      const updatedProject = {
        ...currentProject,
        clips: [...currentProject.clips, clip],
      };
      setCurrentProject(updatedProject);
      updateCurrentProject(updatedProject);
    }
  };

  const handleUploadError = (error: string) => {
    console.error("Upload error:", error);
    // Show toast notification
  };

  const createNewProject = async (name: string) => {
    try {
      const project = await api.createProject(name);
      setCurrentProject(project);
      updateCurrentProject(project);
      setClips(project.clips);
      setHasClips(project.clips.length > 0);
      return project;
    } catch (error) {
      console.error("Failed to create project:", error);
      return null;
    }
  };

  const handleRunClick = async () => {
    if (selectedClips.length === 0) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      // Start processing for each selected clip
      for (const clipId of selectedClips) {
        await api.startProcessing(clipId, {
          model: "sam2-large",
          refinementSteps: 5,
          detailThreshold: 0.5,
          trackerModel: "xmem",
          outputFormat: "prores4444",
          colorSpace: "srgb",
          preserveAlpha: false,
        });
      }
    } catch (error) {
      console.error("Failed to start processing:", error);
      setIsProcessing(false);
    }
  };

  const handleStopClick = async () => {
    setIsProcessing(false);
    // Would stop active jobs here
  };

  const handleClipSelect = (clipIds: string[]) => {
    setSelectedClips(clipIds);
  };

  const handleClipClick = (clipId: string) => {
    // Handle single clip selection
    if (selectedClips.includes(clipId)) {
      setSelectedClips((prev) => prev.filter((id) => id !== clipId));
    } else {
      setSelectedClips((prev) => [...prev, clipId]);
    }
  };

  return (
    <div className="flex h-screen bg-[#141300]">
      {/* Navigation Sidebar */}
      <Navigation />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        <Header gpuInfo={gpuInfo} />

        <div className="flex-1 flex">
          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            {!hasClips ? (
              <WelcomeScreen
                onUploadClick={() => setShowUpload(true)}
                onExportClick={() => setShowExport(true)}
              />
            ) : (
              <>
                <div className="flex-1 flex">
                  <DualViewer />
                  <ParameterPanel />
                </div>

                <IOTray
                  clips={clips}
                  selectedClips={selectedClips}
                  onClipSelect={handleClipSelect}
                  onClipClick={handleClipClick}
                />

                <StatusBar
                  isProcessing={isProcessing}
                  progress={progress}
                  currentFrame={currentFrame}
                  totalFrames={totalFrames}
                  elapsedTime={elapsedTime}
                  eta={eta}
                  onRunClick={handleRunClick}
                  onStopClick={handleStopClick}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[#1A1900] border-[#2A2910] rounded-none p-6 max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#E0E0E0]">Upload Files</h2>
              <button
                onClick={() => setShowUpload(false)}
                className="text-[#999980] hover:text-[#E0E0E0]"
              >
                ✕
              </button>
            </div>
            <FileUpload
              projectId={currentProject?.id}
              onUploadComplete={handleUploadComplete}
              onUploadError={handleUploadError}
            />
          </div>
        </div>
      )}

      {showExport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[#1A1900] border-[#2A2910] rounded-none p-6 max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#E0E0E0]">
                Export Options
              </h2>
              <button
                onClick={() => setShowExport(false)}
                className="text-[#999980] hover:text-[#E0E0E0]"
              >
                ✕
              </button>
            </div>
            <ExportOptions
              clips={clips}
              selectedClips={selectedClips}
              onExportComplete={(job) => {
                console.log("Export completed:", job);
                setShowExport(false);
              }}
              onExportError={(error) => {
                console.error("Export error:", error);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
