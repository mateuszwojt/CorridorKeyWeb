// API types and client for Corridor Key backend integration

export interface ClipEntry {
  id: string;
  name: string;
  type: "video" | "image";
  frames: number;
  status: "raw" | "extracting" | "masked" | "ready" | "complete" | "error";
  thumbnail?: string;
  inputPath?: string;
  outputPath?: string;
  metadata?: {
    duration?: number;
    resolution?: [number, number];
    fps?: number;
    codec?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface InferenceParams {
  model: "sam2-large" | "sam2-base" | "sam2-small";
  refinementSteps: number;
  detailThreshold: number;
  trackerModel: "xmem" | "deaot";
  outputFormat: "prores4444" | "png-sequence" | "exr-sequence";
  colorSpace: "srgb" | "rec709" | "acescg";
  preserveAlpha: boolean;
  inOutRange?: {
    start: number;
    end: number;
  };
}

export interface ProcessingJob {
  id: string;
  clipId: string;
  status: "queued" | "processing" | "completed" | "error";
  progress: number;
  currentFrame: number;
  totalFrames: number;
  elapsedTime: number;
  eta: number;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface GPUInfo {
  gpu: string;
  vramTotal: number;
  vramUsed: number;
  vramFree: number;
  utilization: number;
  temperature?: number;
}

export interface Project {
  id: string;
  name: string;
  folderName: string;  // Actual folder name for routing
  clips: ClipEntry[];
  settings: InferenceParams;
  createdAt: string;
  updatedAt: string;
}

// API Client
class CorridorKeyAPI {
  private baseUrl: string;
  private wsUrl: string;

  constructor(baseUrl: string = "http://localhost:8000/api") {
    this.baseUrl = baseUrl;
    this.wsUrl = baseUrl.replace("http", "ws").replace("/api", "") + "/api/ws";
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Request timeout - please try again");
      }
      throw error;
    }
  }

  // Project Management
  async createProject(name: string): Promise<Project> {
    return this.request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async getProject(projectId: string): Promise<Project> {
    return this.request<Project>(`/projects/${projectId}`);
  }

  async updateProject(
    projectId: string,
    updates: Partial<Project>
  ): Promise<Project> {
    return this.request<Project>(`/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async listProjects(): Promise<Project[]> {
    return this.request<Project[]>("/projects");
  }

  // Clip Management
  async uploadClip(file: File, projectId?: string): Promise<ClipEntry> {
    const formData = new FormData();
    formData.append("file", file);
    if (projectId) {
      formData.append("project_id", projectId);
    }

    const response = await fetch(`${this.baseUrl}/clips/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Upload Error: ${response.status} - ${errorText}`);
    }

    return response.json();
  }

  async getClip(clipId: string): Promise<ClipEntry> {
    return this.request<ClipEntry>(`/clips/${clipId}`);
  }

  async updateClip(
    clipId: string,
    updates: Partial<ClipEntry>
  ): Promise<ClipEntry> {
    return this.request<ClipEntry>(`/clips/${clipId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  }

  async deleteClip(clipId: string): Promise<void> {
    await this.request<void>(`/clips/${clipId}`, {
      method: "DELETE",
    });
  }

  async getClipThumbnail(clipId: string): Promise<string> {
    return `${this.baseUrl}/clips/${clipId}/thumbnail`;
  }

  async getClipPreview(clipId: string, frame: number): Promise<string> {
    return `${this.baseUrl}/clips/${clipId}/preview?frame=${frame}`;
  }

  // Processing
  async startProcessing(
    clipId: string,
    params: InferenceParams
  ): Promise<ProcessingJob> {
    return this.request<ProcessingJob>("/processing/start", {
      method: "POST",
      body: JSON.stringify({ clipId, params }),
    });
  }

  async stopProcessing(jobId: string): Promise<void> {
    await this.request<void>(`/processing/${jobId}/stop`, {
      method: "POST",
    });
  }

  async getProcessingJob(jobId: string): Promise<ProcessingJob> {
    return this.request<ProcessingJob>(`/processing/${jobId}`);
  }

  async getProcessingJobs(clipId?: string): Promise<ProcessingJob[]> {
    const query = clipId ? `?clipId=${clipId}` : "";
    return this.request<ProcessingJob[]>(`/processing${query}`);
  }

  // System Info
  async getGPUInfo(): Promise<GPUInfo> {
    return this.request<GPUInfo>("/system/gpu");
  }

  async getSystemStatus(): Promise<{
    status: "ready" | "busy" | "error";
    activeJobs: number;
    queuedJobs: number;
  }> {
    return this.request("/system/status");
  }

  // Export
  async exportClip(
    clipId: string,
    format: string,
    options: Record<string, unknown>
  ): Promise<string> {
    return this.request<string>("/export", {
      method: "POST",
      body: JSON.stringify({ clipId, format, options }),
    });
  }

  async downloadExport(exportId: string): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/export/${exportId}/download`);
    if (!response.ok) {
      throw new Error(
        `Download Error: ${response.status} ${response.statusText}`
      );
    }
    return response.blob();
  }

  // WebSocket
  createWebSocket(): WebSocket {
    return new WebSocket(this.wsUrl);
  }
}

export const api = new CorridorKeyAPI();
export type { CorridorKeyAPI };
