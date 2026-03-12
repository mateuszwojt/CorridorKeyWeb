"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  Download, 
  Settings, 
  CheckCircle,
  AlertCircle,
  Clock,
  X
} from 'lucide-react';
import { api, ClipEntry } from '@/lib/api';

interface ExportOptions {
  format: 'prores4444' | 'prores422' | 'png-sequence' | 'exr-sequence' | 'mp4' | 'mov';
  quality: 'lossless' | 'high' | 'medium' | 'low';
  resolution: 'original' | '4k' | '1080p' | '720p' | '480p';
  frameRate: 'original' | '60' | '30' | '24' | '25';
  colorSpace: 'srgb' | 'rec709' | 'acescg' | 'rec2020';
  alphaChannel: 'embedded' | 'separate' | 'none';
  compression: 'none' | 'h264' | 'h265' | 'prores' | 'dnxhd';
  bitrate?: number;
  audioSettings?: {
    codec: 'aac' | 'pcm' | 'none';
    sampleRate: 48000 | 44100 | 22050;
    bitrate: 128 | 256 | 320;
  };
}

interface ExportJob {
  id: string;
  clipId: string;
  clipName: string;
  options: ExportOptions;
  status: 'queued' | 'processing' | 'completed' | 'error';
  progress: number;
  estimatedTime?: number;
  downloadUrl?: string;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

interface ExportOptionsProps {
  clips: ClipEntry[];
  selectedClips: string[];
  onExportComplete?: (job: ExportJob) => void;
  onExportError?: (error: string) => void;
}

export const ExportOptions: React.FC<ExportOptionsProps> = ({
  clips,
  selectedClips,
  onExportComplete,
  onExportError,
}) => {
  const [activeTab, setActiveTab] = useState('quick');
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'prores4444',
    quality: 'lossless',
    resolution: 'original',
    frameRate: 'original',
    colorSpace: 'rec709',
    alphaChannel: 'embedded',
    compression: 'prores',
    audioSettings: {
      codec: 'aac',
      sampleRate: 48000,
      bitrate: 256,
    },
  });
  const [exportJobs, setExportJobs] = useState<ExportJob[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  const formatPresets = [
    {
      name: 'ProRes 4444 (Best Quality)',
      format: 'prores4444' as const,
      quality: 'lossless' as const,
      compression: 'prores' as const,
      alphaChannel: 'embedded' as const,
      description: 'Best quality, larger file size',
    },
    {
      name: 'ProRes 422 HQ',
      format: 'prores422' as const,
      quality: 'high' as const,
      compression: 'prores' as const,
      alphaChannel: 'embedded' as const,
      description: 'High quality, balanced size',
    },
    {
      name: 'PNG Sequence',
      format: 'png-sequence' as const,
      quality: 'lossless' as const,
      compression: 'none' as const,
      alphaChannel: 'embedded' as const,
      description: 'Individual frames, lossless',
    },
    {
      name: 'EXR Sequence',
      format: 'exr-sequence' as const,
      quality: 'lossless' as const,
      compression: 'none' as const,
      alphaChannel: 'embedded' as const,
      description: 'HDR format, VFX pipeline',
    },
    {
      name: 'H.264 MP4',
      format: 'mp4' as const,
      quality: 'high' as const,
      compression: 'h264' as const,
      alphaChannel: 'none' as const,
      description: 'Web/delivery format',
    },
  ];

  const applyPreset = (preset: typeof formatPresets[0]) => {
    setExportOptions(prev => ({
      ...prev,
      format: preset.format,
      quality: preset.quality,
      compression: preset.compression,
      alphaChannel: preset.alphaChannel,
    }));
  };

  const startExport = async (clipsToExport: ClipEntry[]) => {
    setIsExporting(true);
    
    try {
      for (const clip of clipsToExport) {
        const job: Omit<ExportJob, 'id' | 'createdAt'> = {
          clipId: clip.id,
          clipName: clip.name,
          options: exportOptions,
          status: 'queued',
          progress: 0,
        };

        // Start export job
        const exportId = await api.exportClip(clip.id, exportOptions.format, exportOptions as unknown as Record<string, unknown>);
        
        const fullJob: ExportJob = {
          ...job,
          id: exportId,
          createdAt: new Date().toISOString(),
        };

        setExportJobs(prev => [...prev, fullJob]);
        
        // Simulate progress updates (in real app, this would come from WebSocket)
        simulateExportProgress(fullJob.id);
      }
    } catch (error) {
      onExportError?.('Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const simulateExportProgress = (jobId: string) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        
        setExportJobs(prev => prev.map(job => 
          job.id === jobId 
            ? { 
                ...job, 
                status: 'completed', 
                progress: 100,
                completedAt: new Date().toISOString(),
                downloadUrl: `/api/export/${jobId}/download`
              }
            : job
        ));
        
        const completedJob = exportJobs.find(j => j.id === jobId);
        if (completedJob) {
          onExportComplete?.(completedJob);
        }
      } else {
        setExportJobs(prev => prev.map(job => 
          job.id === jobId 
            ? { ...job, progress, status: 'processing' }
            : job
        ));
      }
    }, 1000);
  };

  const downloadExport = async (job: ExportJob) => {
    if (job.downloadUrl) {
      try {
        const blob = await api.downloadExport(job.id);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${job.clipName}.${exportOptions.format === 'png-sequence' ? 'zip' : exportOptions.format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (error) {
        onExportError?.('Download failed');
      }
    }
  };

  const removeJob = (jobId: string) => {
    setExportJobs(prev => prev.filter(job => job.id !== jobId));
  };

  const getEstimatedFileSize = (clip: ClipEntry, options: ExportOptions): string => {
    // Rough estimation based on format and quality
    const baseSize = clip.frames * 1920 * 1080 * 4; // Rough estimate in bytes
    let multiplier = 1;

    switch (options.format) {
      case 'prores4444': multiplier = 1.5; break;
      case 'prores422': multiplier = 1.2; break;
      case 'png-sequence': multiplier = 2; break;
      case 'exr-sequence': multiplier = 4; break;
      case 'mp4': multiplier = 0.1; break;
    }

    switch (options.quality) {
      case 'lossless': multiplier *= 1; break;
      case 'high': multiplier *= 0.8; break;
      case 'medium': multiplier *= 0.5; break;
      case 'low': multiplier *= 0.3; break;
    }

    const size = baseSize * multiplier;
    if (size > 1024 * 1024 * 1024) {
      return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    } else if (size > 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      return `${(size / 1024).toFixed(1)} KB`;
    }
  };

  const eligibleClips = selectedClips.length > 0 
    ? clips.filter(clip => selectedClips.includes(clip.id) && clip.status === 'complete')
    : clips.filter(clip => clip.status === 'complete');

  return (
    <div className="space-y-6">
      <Card className="bg-[#1A1900] border-[#2A2910] rounded-none">
        <div className="p-4">
          <h3 className="text-lg font-semibold text-[#E0E0E0] mb-4">Export Options</h3>
          
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 bg-[#2A2910] border-0 rounded-none">
              <TabsTrigger value="quick" className="data-[state=active]:bg-[#FFF203] data-[state=active]:text-black rounded-none">
                Quick Export
              </TabsTrigger>
              <TabsTrigger value="advanced" className="data-[state=active]:bg-[#FFF203] data-[state=active]:text-black rounded-none">
                Advanced
              </TabsTrigger>
            </TabsList>

            <TabsContent value="quick" className="space-y-4 mt-4">
              <div>
                <h4 className="text-sm font-medium text-[#E0E0E0] mb-3">Format Presets</h4>
                <div className="grid grid-cols-1 gap-2">
                  {formatPresets.map((preset, index) => (
                    <Card
                      key={index}
                      className={`p-3 border-[#2A2910] rounded-none cursor-pointer transition-colors ${
                        exportOptions.format === preset.format && 
                        exportOptions.quality === preset.quality &&
                        exportOptions.compression === preset.compression
                          ? 'bg-[#2A2910] border-[#FFF203]'
                          : 'bg-[#1A1900] hover:bg-[#2A2910]'
                      }`}
                      onClick={() => applyPreset(preset)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="text-sm font-medium text-[#E0E0E0]">{preset.name}</h5>
                          <p className="text-xs text-[#999980]">{preset.description}</p>
                        </div>
                        {exportOptions.format === preset.format && 
                         exportOptions.quality === preset.quality &&
                         exportOptions.compression === preset.compression && (
                          <CheckCircle className="h-4 w-4 text-[#FFF203]" />
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="advanced" className="space-y-4 mt-4">
              <ScrollArea className="h-64">
                <div className="space-y-4 pr-4">
                  {/* Advanced options would go here */}
                  <div>
                    <h4 className="text-sm font-medium text-[#E0E0E0] mb-2">Video Settings</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-[#999980] block mb-1">Format</label>
                        <select 
                          value={exportOptions.format}
                          onChange={(e) => setExportOptions(prev => ({ ...prev, format: e.target.value as ExportOptions['format'] }))}
                          className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-2 py-1 text-sm rounded-none"
                        >
                          <option value="prores4444">ProRes 4444</option>
                          <option value="prores422">ProRes 422</option>
                          <option value="png-sequence">PNG Sequence</option>
                          <option value="exr-sequence">EXR Sequence</option>
                          <option value="mp4">MP4</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="text-xs text-[#999980] block mb-1">Quality</label>
                        <select 
                          value={exportOptions.quality}
                          onChange={(e) => setExportOptions(prev => ({ ...prev, quality: e.target.value as ExportOptions['quality'] }))}
                          className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-2 py-1 text-sm rounded-none"
                        >
                          <option value="lossless">Lossless</option>
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* More advanced options... */}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          {/* Export Summary */}
          <div className="mt-6 p-3 bg-[#141300] rounded-none">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-[#E0E0E0]">
                Export Summary ({eligibleClips.length} clips)
              </h4>
              <Badge variant="secondary" className="bg-[#FFF203] text-black border-0 rounded-none text-xs">
                {eligibleClips.reduce((total, clip) => total + clip.frames, 0).toLocaleString()} frames
              </Badge>
            </div>
            
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {eligibleClips.slice(0, 3).map(clip => (
                <div key={clip.id} className="flex items-center justify-between text-xs">
                  <span className="text-[#999980] truncate flex-1">{clip.name}</span>
                  <span className="text-[#E0E0E0] ml-2">{getEstimatedFileSize(clip, exportOptions)}</span>
                </div>
              ))}
              {eligibleClips.length > 3 && (
                <div className="text-xs text-[#999980]">
                  ... and {eligibleClips.length - 3} more clips
                </div>
              )}
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex space-x-3">
            <Button
              onClick={() => startExport(eligibleClips)}
              disabled={eligibleClips.length === 0 || isExporting}
              className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
            >
              <Download className="h-4 w-4 mr-2" />
              Export {eligibleClips.length} Clip{eligibleClips.length !== 1 ? 's' : ''}
            </Button>
            
            <Button
              variant="outline"
              className="bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
            >
              <Settings className="h-4 w-4 mr-2" />
              Queue Export
            </Button>
          </div>
        </div>
      </Card>

      {/* Export Jobs */}
      {exportJobs.length > 0 && (
        <Card className="bg-[#1A1900] border-[#2A2910] rounded-none">
          <div className="p-4">
            <h3 className="text-lg font-semibold text-[#E0E0E0] mb-4">Export Jobs</h3>
            
            <div className="space-y-3">
              {exportJobs.map(job => (
                <Card key={job.id} className="bg-[#141300] border-[#2A2910] rounded-none p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {job.status === 'completed' ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : job.status === 'error' ? (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <Clock className="h-4 w-4 text-blue-500" />
                      )}
                      <span className="text-sm font-medium text-[#E0E0E0]">{job.clipName}</span>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary" className={`text-xs border-0 rounded-none ${
                        job.status === 'completed' ? 'bg-green-500' :
                        job.status === 'error' ? 'bg-red-500' :
                        job.status === 'processing' ? 'bg-blue-500' :
                        'bg-gray-500'
                      } text-white`}>
                        {job.status}
                      </Badge>
                      
                      {job.status === 'completed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadExport(job)}
                          className="text-[#FFF203] hover:bg-[#2A2910] h-6 w-6 p-0"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeJob(job.id)}
                        className="text-[#999980] hover:text-[#E0E0E0] h-6 w-6 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {(job.status === 'processing' || job.status === 'queued') && (
                    <div className="space-y-1">
                      <Progress value={job.progress} className="h-1" />
                      <div className="flex justify-between text-xs text-[#999980]">
                        <span>{job.progress}%</span>
                        {job.estimatedTime && (
                          <span>~{Math.ceil(job.estimatedTime / 60)} min</span>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {job.error && (
                    <p className="text-xs text-red-400 mt-1">{job.error}</p>
                  )}
                </Card>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
