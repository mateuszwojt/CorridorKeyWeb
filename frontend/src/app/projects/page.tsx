"use client";

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  FolderPlus,
  Folder,
  Film,
  Calendar,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";
import { api, Project } from "@/lib/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const projectList = await api.listProjects();
        setProjects(projectList);
      } catch (error) {
        console.error("Failed to load projects:", error);
      } finally {
        setLoading(false);
      }
    };

    loadProjects();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;

    setIsCreating(true);
    try {
      const newProject = await api.createProject(newProjectName.trim());
      setProjects([newProject, ...projects]);
      setIsCreateDialogOpen(false);
      setNewProjectName("");
    } catch (error) {
      console.error("Failed to create project:", error);
      alert("Failed to create project. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsCreateDialogOpen(open);
    if (!open) {
      setNewProjectName("");
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#141300]">
      {/* Header */}
      <header
        className="flex items-center justify-between px-4 py-2 border-b border-[#2A2910]"
        style={{ backgroundColor: "var(--menu-bar)" }}
      >
        <div className="flex items-center space-x-4">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>

          <div className="flex items-center space-x-2">
            <Folder className="h-5 w-5 text-[#FFF203]" />
            <h1 className="text-xl font-bold text-[#E0E0E0]">Projects</h1>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <Button
            className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
            onClick={() => setIsCreateDialogOpen(true)}
          >
            <FolderPlus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="text-[#999980]">Loading projects...</div>
            </div>
          ) : projects.length === 0 ? (
            <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-12">
              <div className="text-center">
                <Folder className="h-16 w-16 text-[#999980] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-[#E0E0E0] mb-2">
                  No Projects Yet
                </h2>
                <p className="text-[#999980] mb-6">
                  Create your first project to start processing media files
                </p>
                <Button
                  className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
                  onClick={() => setIsCreateDialogOpen(true)}
                >
                  <FolderPlus className="h-4 w-4 mr-2" />
                  Create Project
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="bg-[#1A1900] border-[#2A2910] rounded-none overflow-hidden hover:border-[#FFF203] transition-colors"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-[#E0E0E0] mb-1">
                          {project.name}
                        </h3>
                        <div className="flex items-center space-x-2 text-sm text-[#999980]">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(project.createdAt)}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#999980] hover:text-[#E0E0E0] hover:bg-[#2A2910] border-0 rounded-none"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#999980]">Clips</span>
                        <Badge
                          variant="secondary"
                          className="text-xs px-2 py-1 bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none"
                        >
                          {project.clips.length}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#999980]">Status</span>
                        <Badge
                          variant="secondary"
                          className="text-xs px-2 py-1 bg-[#22C55E] text-black border-0 rounded-none"
                        >
                          Active
                        </Badge>
                      </div>

                      {project.clips.length > 0 && (
                        <div className="pt-3 border-t border-[#2A2910]">
                          <div className="flex items-center space-x-2 text-sm text-[#999980]">
                            <Film className="h-4 w-4" />
                            <span>{project.clips.length} media files</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex space-x-2">
                      <Link
                        href={`/projects/${encodeURIComponent(
                          project.folderName
                        )}`}
                        className="flex-1"
                      >
                        <Button className="w-full bg-[#2A2910] text-[#E0E0E0] hover:bg-[#3A3920] hover:text-[#FFF203] border-[#454430] rounded-none">
                          Open Project
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Project Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Enter a name for your new project. This will create a new folder
              to organize your media files.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project Name</Label>
              <Input
                id="project-name"
                placeholder="My Awesome Project"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isCreating) {
                    handleCreateProject();
                  }
                }}
                autoFocus
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsCreateDialogOpen(false)}
              disabled={isCreating}
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateProject}
              disabled={!newProjectName.trim() || isCreating}
              className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
            >
              <FolderPlus className="h-4 w-4 mr-2" />
              {isCreating ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
