"use client";

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Play, Square, Clock, Cpu, Film, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { api, ProcessingJob } from '@/lib/api';

export default function ProcessingPage() {
  const [activeJobs, setActiveJobs] = useState<ProcessingJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // This would normally connect to WebSocket for real-time updates
    // For now, we'll simulate with polling
    const loadJobs = async () => {
      try {
        // In a real implementation, this would fetch from API
        // const jobs = await api.getActiveJobs();
        // setActiveJobs(jobs);
        
        // Mock data for demonstration
        const mockJobs: ProcessingJob[] = [
          {
            id: '1',
            clipId: 'clip-1',
            status: 'processing',
            progress: 65,
            currentFrame: 780,
            totalFrames: 1200,
            elapsedTime: 156,
            eta: 84,
            startedAt: new Date().toISOString()
          },
          {
            id: '2',
            clipId: 'clip-2',
            status: 'queued',
            progress: 0,
            currentFrame: 0,
            totalFrames: 850,
            elapsedTime: 0,
            eta: 170,
            startedAt: new Date().toISOString()
          }
        ];
        
        setActiveJobs(mockJobs);
      } catch (error) {
        console.error('Failed to load jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    loadJobs();
    
    // Simulate real-time updates
    const interval = setInterval(() => {
      setActiveJobs(prev => prev.map(job => {
        if (job.status === 'processing' && job.progress < 100) {
          return {
            ...job,
            progress: Math.min(job.progress + 2, 100),
            currentFrame: Math.min(job.currentFrame + 24, job.totalFrames),
            elapsedTime: job.elapsedTime + 1,
            eta: Math.max(0, job.eta - 1)
          };
        }
        return job;
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processing': return 'bg-blue-500 text-white';
      case 'queued': return 'bg-yellow-500 text-black';
      case 'completed': return 'bg-green-500 text-white';
      case 'error': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const handleStopJob = async (jobId: string) => {
    try {
      await api.stopProcessing(jobId);
      setActiveJobs(prev => prev.map(job => 
        job.id === jobId 
          ? { ...job, status: 'error' as const, error: 'Stopped by user' }
          : job
      ));
    } catch (error) {
      console.error('Failed to stop job:', error);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#141300]">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-[#2A2910]" style={{ backgroundColor: 'var(--menu-bar)' }}>
        <div className="flex items-center space-x-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          
          <div className="flex items-center space-x-2">
            <Play className="h-5 w-5 text-[#FFF203]" />
            <h1 className="text-xl font-bold text-[#E0E0E0]">Processing</h1>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-[#999980]">
          <span>Active Jobs:</span>
          <span className="text-[#E0E0E0]">{activeJobs.filter(job => job.status === 'processing').length}</span>
          <span className="ml-4">Queued:</span>
          <span className="text-[#E0E0E0]">{activeJobs.filter(job => job.status === 'queued').length}</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="text-[#999980]">Loading processing jobs...</div>
            </div>
          ) : activeJobs.length === 0 ? (
            <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-12">
              <div className="text-center">
                <Play className="h-16 w-16 text-[#999980] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-[#E0E0E0] mb-2">
                  No Active Jobs
                </h2>
                <p className="text-[#999980] mb-6">
                  Start processing clips to see them here
                </p>
                <Link href="/upload">
                  <Button className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none">
                    Upload Files
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-6">
              {activeJobs.map((job) => (
                <Card key={job.id} className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <Film className="h-5 w-5 text-[#FFF203]" />
                        <h3 className="text-lg font-semibold text-[#E0E0E0]">
                          Clip {job.clipId}
                        </h3>
                        <Badge className={`text-xs px-2 py-1 ${getStatusColor(job.status)} border-0 rounded-none`}>
                          {job.status.toUpperCase()}
                        </Badge>
                      </div>

                      {job.status === 'processing' && (
                        <div className="space-y-3">
                          <div>
                            <div className="flex items-center justify-between text-sm mb-2">
                              <span className="text-[#E0E0E0]">Progress</span>
                              <span className="text-[#E0E0E0]">{job.progress}%</span>
                            </div>
                            <Progress value={job.progress} className="h-2" />
                          </div>

                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <Clock className="h-4 w-4 text-[#999980]" />
                              <div>
                                <div className="text-[#999980]">Elapsed</div>
                                <div className="text-[#E0E0E0]">{formatTime(job.elapsedTime)}</div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Clock className="h-4 w-4 text-[#999980]" />
                              <div>
                                <div className="text-[#999980]">ETA</div>
                                <div className="text-[#E0E0E0]">{formatTime(job.eta)}</div>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <Film className="h-4 w-4 text-[#999980]" />
                              <div>
                                <div className="text-[#999980]">Frames</div>
                                <div className="text-[#E0E0E0]">{job.currentFrame}/{job.totalFrames}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {job.status === 'queued' && (
                        <div className="flex items-center space-x-2 text-[#999980]">
                          <Clock className="h-4 w-4" />
                          <span>Waiting to start processing...</span>
                        </div>
                      )}

                      {job.status === 'error' && (
                        <div className="flex items-center space-x-2 text-red-400">
                          <AlertTriangle className="h-4 w-4" />
                          <span>{job.error || 'Processing failed'}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      {job.status === 'processing' && (
                        <Button 
                          onClick={() => handleStopJob(job.id)}
                          className="bg-red-600 hover:bg-red-700 text-white rounded-none"
                        >
                          <Square className="h-4 w-4 mr-2" />
                          Stop
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
