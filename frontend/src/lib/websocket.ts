import { api, ProcessingJob, GPUInfo, ClipEntry } from "./api";

export type WebSocketMessage =
  | { type: "job.update"; data: ProcessingJob }
  | { type: "job.started"; data: ProcessingJob }
  | { type: "job.completed"; data: ProcessingJob }
  | { type: "job.error"; data: ProcessingJob & { error: string } }
  | { type: "gpu.update"; data: GPUInfo }
  | { type: "clip.update"; data: ClipEntry }
  | {
      type: "extraction.progress";
      data: {
        clip_id: string;
        clip_name: string;
        current_frame: number;
        total_frames: number;
        progress: number;
      };
    }
  | {
      type: "extraction.completed";
      data: { clip_id: string; clip_name: string; frames_extracted: number };
    }
  | {
      type: "extraction.error";
      data: { clip_id: string; clip_name: string; error: string };
    }
  | {
      type: "system.status";
      data: {
        status: "ready" | "busy" | "error";
        activeJobs: number;
        queuedJobs: number;
      };
    }
  | { type: "ping" }
  | { type: "pong" };

export type WebSocketEventHandler = {
  onJobUpdate?: (job: ProcessingJob) => void;
  onJobStarted?: (job: ProcessingJob) => void;
  onJobCompleted?: (job: ProcessingJob) => void;
  onJobError?: (job: ProcessingJob, error: string) => void;
  onGPUUpdate?: (gpu: GPUInfo) => void;
  onClipUpdate?: (clip: ClipEntry) => void;
  onExtractionProgress?: (data: {
    clip_id: string;
    clip_name: string;
    current_frame: number;
    total_frames: number;
    progress: number;
  }) => void;
  onExtractionCompleted?: (data: {
    clip_id: string;
    clip_name: string;
    frames_extracted: number;
  }) => void;
  onExtractionError?: (data: {
    clip_id: string;
    clip_name: string;
    error: string;
  }) => void;
  onSystemStatus?: (status: {
    status: "ready" | "busy" | "error";
    activeJobs: number;
    queuedJobs: number;
  }) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
};

export class WebSocketService {
  private ws: WebSocket | null = null;
  private handlers: WebSocketEventHandler = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnecting = false;
  private isManualClose = false;
  private pingInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.connect();
  }

  private connect() {
    if (this.isConnecting || this.isManualClose) {
      return;
    }

    this.isConnecting = true;

    try {
      this.ws = api.createWebSocket();

      this.ws.onopen = () => {
        console.log("WebSocket connected");
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.handlers.onConnect?.();

        // Start ping interval to keep connection alive
        this.startPingInterval();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };

      this.ws.onclose = (event) => {
        console.log("WebSocket disconnected:", event.code, event.reason);
        this.isConnecting = false;
        this.stopPingInterval();
        this.handlers.onDisconnect?.();

        if (
          !this.isManualClose &&
          this.reconnectAttempts < this.maxReconnectAttempts
        ) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        this.handlers.onError?.(error);
      };
    } catch (error) {
      console.error("Failed to create WebSocket connection:", error);
      this.isConnecting = false;
      this.scheduleReconnect();
    }
  }

  private handleMessage(message: WebSocketMessage) {
    switch (message.type) {
      case "job.update":
        this.handlers.onJobUpdate?.(message.data);
        break;
      case "job.started":
        this.handlers.onJobStarted?.(message.data);
        break;
      case "job.completed":
        this.handlers.onJobCompleted?.(message.data);
        break;
      case "job.error":
        this.handlers.onJobError?.(
          message.data,
          message.data.error || "Unknown error"
        );
        break;
      case "gpu.update":
        this.handlers.onGPUUpdate?.(message.data);
        break;
      case "clip.update":
        this.handlers.onClipUpdate?.(message.data);
        break;
      case "extraction.progress":
        this.handlers.onExtractionProgress?.(message.data);
        break;
      case "extraction.completed":
        this.handlers.onExtractionCompleted?.(message.data);
        break;
      case "extraction.error":
        this.handlers.onExtractionError?.(message.data);
        break;
      case "system.status":
        this.handlers.onSystemStatus?.(message.data);
        break;
      case "ping":
        this.send({ type: "pong" });
        break;
      case "pong":
        // Pong received, connection is alive
        break;
    }
  }

  private startPingInterval() {
    this.stopPingInterval();
    this.pingInterval = setInterval(() => {
      this.send({ type: "ping" });
    }, 30000); // Ping every 30 seconds
  }

  private stopPingInterval() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private scheduleReconnect() {
    setTimeout(() => {
      this.reconnectAttempts++;
      console.log(
        `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`
      );
      this.connect();
    }, this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)); // Exponential backoff
  }

  public send(
    message: Omit<WebSocketMessage, "type"> & { type: WebSocketMessage["type"] }
  ) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn("WebSocket not connected, message not sent:", message);
    }
  }

  public subscribe(handlers: WebSocketEventHandler) {
    this.handlers = { ...this.handlers, ...handlers };
  }

  public unsubscribe(handlers: Partial<WebSocketEventHandler>) {
    Object.keys(handlers).forEach((key) => {
      delete this.handlers[key as keyof WebSocketEventHandler];
    });
  }

  public disconnect() {
    this.isManualClose = true;
    this.stopPingInterval();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  public reconnect() {
    this.isManualClose = false;
    this.reconnectAttempts = 0;

    if (this.ws) {
      this.ws.close();
    }

    this.connect();
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public getConnectionState(): "connecting" | "open" | "closing" | "closed" {
    if (!this.ws) return "closed";

    switch (this.ws.readyState) {
      case WebSocket.CONNECTING:
        return "connecting";
      case WebSocket.OPEN:
        return "open";
      case WebSocket.CLOSING:
        return "closing";
      case WebSocket.CLOSED:
        return "closed";
      default:
        return "closed";
    }
  }
}

// Singleton instance
export const wsService = new WebSocketService();
