import React from 'react';
import { Project, InferenceParams } from './api';

export interface SessionState {
  currentProject?: Project;
  recentProjects: Project[];
  userPreferences: {
    defaultParams: InferenceParams;
    uiSettings: {
      showTooltips: boolean;
      autoSave: boolean;
      theme: 'dark' | 'light';
      language: string;
    };
    workspace: {
      lastOpenProject?: string;
      windowState: {
        width: number;
        height: number;
        maximized: boolean;
      };
      panelSizes: {
        viewerWidth: number;
        parameterWidth: number;
        trayHeight: number;
      };
    };
  };
  processingHistory: {
    jobId: string;
    clipId: string;
    params: InferenceParams;
    timestamp: string;
    status: 'completed' | 'error' | 'cancelled';
  }[];
}

const DEFAULT_SESSION_STATE: SessionState = {
  recentProjects: [],
  userPreferences: {
    defaultParams: {
      model: 'sam2-large',
      refinementSteps: 5,
      detailThreshold: 0.5,
      trackerModel: 'xmem',
      outputFormat: 'prores4444',
      colorSpace: 'srgb',
      preserveAlpha: false,
    },
    uiSettings: {
      showTooltips: true,
      autoSave: true,
      theme: 'dark',
      language: 'en',
    },
    workspace: {
      windowState: {
        width: 1920,
        height: 1080,
        maximized: false,
      },
      panelSizes: {
        viewerWidth: 800,
        parameterWidth: 320,
        trayHeight: 200,
      },
    },
  },
  processingHistory: [],
};

export class SessionManager {
  private static readonly STORAGE_KEY = 'corridorkey_session';
  private static readonly MAX_RECENT_PROJECTS = 10;
  private static readonly MAX_PROCESSING_HISTORY = 100;

  static loadSession(): SessionState {
    try {
      // Check if localStorage is available (client-side only)
      if (typeof window === 'undefined' || !window.localStorage) {
        return { ...DEFAULT_SESSION_STATE };
      }
      
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<SessionState>;
        return this.mergeWithDefaults(parsed);
      }
    } catch (error) {
      console.warn('Failed to load session from localStorage:', error);
    }
    return { ...DEFAULT_SESSION_STATE };
  }

  static saveSession(session: SessionState): void {
    try {
      // Check if localStorage is available (client-side only)
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
      }
    } catch (error) {
      console.warn('Failed to save session to localStorage:', error);
    }
  }

  static updateCurrentProject(project: Project | undefined): SessionState {
    const session = this.loadSession();
    
    if (project) {
      session.currentProject = project;
      
      // Update recent projects
      const existingIndex = session.recentProjects.findIndex(p => p.id === project.id);
      if (existingIndex >= 0) {
        session.recentProjects.splice(existingIndex, 1);
      }
      session.recentProjects.unshift(project);
      
      // Limit recent projects
      if (session.recentProjects.length > this.MAX_RECENT_PROJECTS) {
        session.recentProjects = session.recentProjects.slice(0, this.MAX_RECENT_PROJECTS);
      }
      
      // Update last open project
      session.userPreferences.workspace.lastOpenProject = project.id;
    } else {
      session.currentProject = undefined;
    }
    
    this.saveSession(session);
    return session;
  }

  static addRecentProject(project: Project): SessionState {
    const session = this.loadSession();
    
    const existingIndex = session.recentProjects.findIndex(p => p.id === project.id);
    if (existingIndex >= 0) {
      session.recentProjects.splice(existingIndex, 1);
    }
    
    session.recentProjects.unshift(project);
    
    if (session.recentProjects.length > this.MAX_RECENT_PROJECTS) {
      session.recentProjects = session.recentProjects.slice(0, this.MAX_RECENT_PROJECTS);
    }
    
    this.saveSession(session);
    return session;
  }

  static removeRecentProject(projectId: string): SessionState {
    const session = this.loadSession();
    session.recentProjects = session.recentProjects.filter(p => p.id !== projectId);
    
    if (session.currentProject?.id === projectId) {
      session.currentProject = undefined;
    }
    
    this.saveSession(session);
    return session;
  }

  static updateUserPreferences(preferences: Partial<SessionState['userPreferences']>): SessionState {
    const session = this.loadSession();
    session.userPreferences = { ...session.userPreferences, ...preferences };
    this.saveSession(session);
    return session;
  }

  static updateWorkspace(workspace: Partial<SessionState['userPreferences']['workspace']>): SessionState {
    const session = this.loadSession();
    session.userPreferences.workspace = { ...session.userPreferences.workspace, ...workspace };
    this.saveSession(session);
    return session;
  }

  static addProcessingHistory(entry: SessionState['processingHistory'][0]): SessionState {
    const session = this.loadSession();
    session.processingHistory.unshift(entry);
    
    if (session.processingHistory.length > this.MAX_PROCESSING_HISTORY) {
      session.processingHistory = session.processingHistory.slice(0, this.MAX_PROCESSING_HISTORY);
    }
    
    this.saveSession(session);
    return session;
  }

  static clearProcessingHistory(): SessionState {
    const session = this.loadSession();
    session.processingHistory = [];
    this.saveSession(session);
    return session;
  }

  static clearSession(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to clear session from localStorage:', error);
    }
  }

  static exportSession(): string {
    const session = this.loadSession();
    return JSON.stringify(session, null, 2);
  }

  static importSession(sessionJson: string): boolean {
    try {
      const imported = JSON.parse(sessionJson) as Partial<SessionState>;
      const merged = this.mergeWithDefaults(imported);
      this.saveSession(merged);
      return true;
    } catch (error) {
      console.error('Failed to import session:', error);
      return false;
    }
  }

  private static mergeWithDefaults(partial: Partial<SessionState>): SessionState {
    return {
      currentProject: partial.currentProject,
      recentProjects: partial.recentProjects || [],
      userPreferences: {
        defaultParams: {
          ...DEFAULT_SESSION_STATE.userPreferences.defaultParams,
          ...partial.userPreferences?.defaultParams,
        },
        uiSettings: {
          ...DEFAULT_SESSION_STATE.userPreferences.uiSettings,
          ...partial.userPreferences?.uiSettings,
        },
        workspace: {
          windowState: {
            ...DEFAULT_SESSION_STATE.userPreferences.workspace.windowState,
            ...partial.userPreferences?.workspace?.windowState,
          },
          panelSizes: {
            ...DEFAULT_SESSION_STATE.userPreferences.workspace.panelSizes,
            ...partial.userPreferences?.workspace?.panelSizes,
          },
          lastOpenProject: partial.userPreferences?.workspace?.lastOpenProject,
        },
      },
      processingHistory: partial.processingHistory || [],
    };
  }

  // Auto-save functionality
  private static autoSaveTimer: NodeJS.Timeout | null = null;

  static enableAutoSave(intervalMs: number = 30000): void {
    this.disableAutoSave();
    
    this.autoSaveTimer = setInterval(() => {
      const session = this.loadSession();
      if (session.currentProject && session.userPreferences.uiSettings.autoSave) {
        this.saveSession(session);
      }
    }, intervalMs);
  }

  static disableAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  // Session validation and cleanup
  static validateSession(): SessionState {
    const session = this.loadSession();
    
    // Remove invalid recent projects (missing required fields)
    session.recentProjects = session.recentProjects.filter(project => 
      project.id && project.name && project.clips && Array.isArray(project.clips)
    );
    
    // Clean up processing history (remove entries older than 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    session.processingHistory = session.processingHistory.filter(entry => 
      new Date(entry.timestamp) > thirtyDaysAgo
    );
    
    this.saveSession(session);
    return session;
  }
}

// React hook for session management
export const useSession = () => {
  const [session, setSession] = React.useState<SessionState>(() => 
    SessionManager.loadSession()
  );

  const updateSession = React.useCallback((updates: Partial<SessionState>) => {
    const newSession = { ...session, ...updates };
    SessionManager.saveSession(newSession);
    setSession(newSession);
  }, [session]);

  const updateCurrentProject = React.useCallback((project: Project | undefined) => {
    const newSession = SessionManager.updateCurrentProject(project);
    setSession(newSession);
  }, []);

  const updateUserPreferences = React.useCallback((preferences: Partial<SessionState['userPreferences']>) => {
    const newSession = SessionManager.updateUserPreferences(preferences);
    setSession(newSession);
  }, []);

  const addRecentProject = React.useCallback((project: Project) => {
    const newSession = SessionManager.addRecentProject(project);
    setSession(newSession);
  }, []);

  return {
    session,
    updateSession,
    updateCurrentProject,
    updateUserPreferences,
    addRecentProject,
  };
};
