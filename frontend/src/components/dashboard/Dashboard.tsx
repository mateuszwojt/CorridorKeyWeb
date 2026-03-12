"use client";

import React, { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FolderOpen, Clock, FileCheck, Download } from "lucide-react";
import { api, Project, ClipEntry } from "@/lib/api";

interface DashboardProps {
  onUploadClick?: () => void;
  onProjectClick?: (projectName: string) => void;
}

interface DashboardStats {
  totalProjects: number;
  totalClips: number;
  processedClips: number;
  processingClips: number;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onUploadClick,
  onProjectClick,
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    totalClips: 0,
    processedClips: 0,
    processingClips: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const projectsData = await api.listProjects();
      setProjects(projectsData);

      // Calculate stats
      const totalProjects = projectsData.length;
      let totalClips = 0;
      let processedClips = 0;
      let processingClips = 0;

      projectsData.forEach((project) => {
        totalClips += project.clips.length;
        project.clips.forEach((clip) => {
          if (clip.status === "complete" || clip.status === "ready") {
            processedClips++;
          }
          if (clip.status === "extracting" || clip.status === "masked") {
            processingClips++;
          }
        });
      });

      setStats({
        totalProjects,
        totalClips,
        processedClips,
        processingClips,
      });
      setLoading(false);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      setLoading(false);
    }
  };

  const getRecentProjects = () => {
    return projects
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 5);
  };

  const getProcessedFiles = () => {
    const allClips: Array<ClipEntry & { projectName: string }> = [];
    projects.forEach((project) => {
      project.clips.forEach((clip) => {
        if (clip.status === "complete" || clip.status === "ready") {
          allClips.push({ ...clip, projectName: project.name });
        }
      });
    });
    return allClips
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
      .slice(0, 8);
  };

  const getProcessingQueue = () => {
    const allClips: Array<ClipEntry & { projectName: string }> = [];
    projects.forEach((project) => {
      project.clips.forEach((clip) => {
        if (clip.status === "extracting" || clip.status === "masked") {
          allClips.push({ ...clip, projectName: project.name });
        }
      });
    });
    return allClips;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete":
      case "ready":
        return "text-[#FFF203]";
      case "extracting":
      case "masked":
        return "text-blue-400";
      case "error":
        return "text-red-400";
      default:
        return "text-[#999980]";
    }
  };

  const recentProjects = getRecentProjects();
  const processedFiles = getProcessedFiles();
  const processingQueue = getProcessingQueue();

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#141300]">
        <div className="text-[#999980] text-lg">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#141300] overflow-hidden">
      <div className="flex-1 flex flex-col min-h-0 p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-[0.2em] text-[--primary] [font-family:var(--font-gagarin,_'Open_Sans',_sans-serif)]">
              DASHBOARD
            </h1>
            <p className="text-[#999980] text-sm">
              Overview of your projects and processing activity
            </p>
          </div>
          <Button
            onClick={onUploadClick}
            className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none px-6 py-2"
          >
            <Upload className="h-4 w-4 mr-2" />
            Add New Files
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[#999980] text-xs">Projects</p>
                <p className="text-2xl font-bold text-[#E0E0E0]">
                  {stats.totalProjects}
                </p>
              </div>
              <FolderOpen className="h-6 w-6 text-[#FFF203]" />
            </div>
          </Card>

          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[#999980] text-xs">Total Clips</p>
                <p className="text-2xl font-bold text-[#E0E0E0]">
                  {stats.totalClips}
                </p>
              </div>
              <FileCheck className="h-6 w-6 text-[#FFF203]" />
            </div>
          </Card>

          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[#999980] text-xs">Processed</p>
                <p className="text-2xl font-bold text-[#E0E0E0]">
                  {stats.processedClips}
                </p>
              </div>
              <Download className="h-6 w-6 text-[#FFF203]" />
            </div>
          </Card>

          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[#999980] text-xs">Processing</p>
                <p className="text-2xl font-bold text-[#E0E0E0]">
                  {stats.processingClips}
                </p>
              </div>
              <Clock className="h-6 w-6 text-blue-400" />
            </div>
          </Card>
        </div>

        {/* Main Content Grid - Flex 1 to take remaining space */}
        <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
          {/* Recent Projects */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-4 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-[#E0E0E0]">
                Recent Projects
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={onUploadClick}
                className="text-[#FFF203] hover:bg-[#2A2910] h-8 px-2"
              >
                <Upload className="h-3 w-3 mr-1" />
                New
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {recentProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-[#999980]">
                  <FolderOpen className="h-10 w-10 mb-2 opacity-50" />
                  <p className="text-sm">No projects yet</p>
                  <Button
                    onClick={onUploadClick}
                    size="sm"
                    className="mt-3 bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
                  >
                    Create Project
                  </Button>
                </div>
              ) : (
                recentProjects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => onProjectClick?.(project.folderName)}
                    className="p-2 bg-[#2A2910] hover:bg-[#3A3920] border border-[#454430] hover:border-[#FFF203] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[#E0E0E0] text-sm font-medium truncate">
                          {project.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-[#999980]">
                            {project.clips.length} clip
                            {project.clips.length !== 1 ? "s" : ""}
                          </span>
                          <span className="text-xs text-[#999980]">
                            {formatDate(project.updatedAt)}
                          </span>
                        </div>
                      </div>
                      <FolderOpen className="h-4 w-4 text-[#999980] ml-2 flex-shrink-0" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Processing Queue */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-4 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-[#E0E0E0]">
                Processing Queue
              </h2>
              <Clock className="h-4 w-4 text-blue-400" />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {processingQueue.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-[#999980]">
                  <Clock className="h-10 w-10 mb-2 opacity-50" />
                  <p className="text-sm">No clips processing</p>
                </div>
              ) : (
                processingQueue.map((clip) => (
                  <div
                    key={clip.id}
                    className="p-2 bg-[#2A2910] border border-[#454430]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[#E0E0E0] text-sm font-medium truncate">
                          {clip.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-[#999980]">
                            {clip.projectName}
                          </span>
                          <span
                            className={`text-xs ${getStatusColor(clip.status)}`}
                          >
                            {clip.status}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-2 bg-blue-400 rounded-full animate-pulse ml-2 flex-shrink-0"></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Processed Files */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-4 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-[#E0E0E0]">
                Processed Files
              </h2>
              <FileCheck className="h-4 w-4 text-[#FFF203]" />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {processedFiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-[#999980]">
                  <FileCheck className="h-10 w-10 mb-2 opacity-50" />
                  <p className="text-sm">No processed files yet</p>
                </div>
              ) : (
                processedFiles.map((clip) => (
                  <div
                    key={clip.id}
                    className="p-2 bg-[#2A2910] hover:bg-[#3A3920] border border-[#454430] hover:border-[#FFF203] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[#E0E0E0] text-sm font-medium truncate">
                          {clip.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-[#999980]">
                            {clip.projectName}
                          </span>
                          <span className="text-xs text-[#999980]">
                            {clip.frames}f
                          </span>
                          <span className="text-xs text-[#999980]">
                            {formatDate(clip.updatedAt)}
                          </span>
                        </div>
                      </div>
                      <FileCheck className="h-4 w-4 text-[#FFF203] ml-2 flex-shrink-0" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
