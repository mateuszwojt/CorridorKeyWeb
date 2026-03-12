"use client";

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Film } from 'lucide-react';
import { ClipEntry } from '@/lib/api';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Image as ImageIcon } from 'lucide-react';

interface ClipItem {
  id: string;
  name: string;
  type: 'video' | 'image';
  frames: number;
  status: 'raw' | 'extracting' | 'masked' | 'ready' | 'complete' | 'error';
  thumbnail?: string;
}

const mockClips: ClipItem[] = [
  { id: '1', name: 'interview_01.mp4', type: 'video', frames: 450, status: 'complete' },
  { id: '2', name: 'broll_02.mp4', type: 'video', frames: 180, status: 'ready' },
  { id: '3', name: 'product_shot.mp4', type: 'video', frames: 300, status: 'masked' },
  { id: '4', name: 'background.jpg', type: 'image', frames: 1, status: 'raw' },
];

const getStatusColor = (status: ClipItem['status']) => {
  switch (status) {
    case 'extracting': return 'bg-[#FF8C00]';
    case 'raw': return 'bg-[#808070]';
    case 'masked': return 'bg-[#009ADA]';
    case 'ready': return 'bg-[#FFF203]';
    case 'complete': return 'bg-[#22C55E]';
    case 'error': return 'bg-[#D10000]';
    default: return 'bg-[#808070]';
  }
};

const ClipCard: React.FC<{ clip: ClipItem; onClick?: () => void }> = ({ clip, onClick }) => {
  return (
    <Card 
      className="flex-shrink-0 w-48 bg-[#1A1900] border-[#2A2910] rounded-none cursor-pointer hover:border-[#FFF203] transition-colors"
      onClick={onClick}
    >
      <div className="relative">
        {/* Thumbnail */}
        <div className="aspect-video bg-black flex items-center justify-center">
          {clip.type === 'video' ? (
            <Film className="h-8 w-8 text-gray-600" />
          ) : (
            <ImageIcon className="h-8 w-8 text-gray-600" />
          )}
        </div>
        
        {/* Status Badge */}
        <div className="absolute top-2 right-2">
          <div className={`w-2 h-2 rounded-full ${getStatusColor(clip.status)}`} />
        </div>
      </div>
      
      <div className="p-2">
        <h4 className="text-sm font-medium text-[#E0E0E0] truncate mb-1">
          {clip.name}
        </h4>
        <div className="flex items-center justify-between text-xs text-[#999980]">
          <span>{clip.frames} frames</span>
          <Badge variant="secondary" className={`text-xs px-1 py-0 ${getStatusColor(clip.status)} text-black border-0 rounded-none`}>
            {clip.status.toUpperCase()}
          </Badge>
        </div>
      </div>
    </Card>
  );
};

interface IOTrayProps {
  clips?: ClipEntry[];
  selectedClips?: string[];
  onClipSelect?: (clipIds: string[]) => void;
  onClipClick?: (clipId: string) => void;
}

export const IOTray: React.FC<IOTrayProps> = ({ 
  clips = [],
  selectedClips = [],
  onClipSelect,
  onClipClick
}) => {
  return (
    <div className="border-t border-[#2A2910] bg-[#141300]">
      {/* Input Tray */}
      <div className="border-b border-[#2A2910]">
        <div className="flex items-center justify-between px-4 py-2">
          <h3 className="text-sm font-semibold text-[#999980] tracking-wider">
            INPUT ({mockClips.length})
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none h-8 w-8 p-0"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        
        <ScrollArea className="w-full">
          <div className="flex space-x-2 px-4 pb-2">
            {mockClips.map((clip) => (
              <ClipCard key={clip.id} clip={clip} />
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Exports Tray */}
      <div>
        <div className="flex items-center justify-between px-4 py-2">
          <h3 className="text-sm font-semibold text-[#999980] tracking-wider">
            EXPORTS ({mockClips.filter(c => c.status === 'complete').length})
          </h3>
        </div>
        
        <ScrollArea className="w-full">
          <div className="flex space-x-2 px-4 pb-2">
            {mockClips.filter(clip => clip.status === 'complete').map((clip) => (
              <div
                key={clip.id}
                className={`flex items-center p-2 cursor-pointer border border-[#2A2910] rounded-none ${
                  selectedClips?.includes(clip.id) ? 'bg-[#2A2910]' : 'bg-[#1A1900] hover:bg-[#2A2910]'
                }`}
                onClick={() => {
                  if (onClipClick) onClipClick(clip.id);
                  if (onClipSelect) {
                    const newSelection = selectedClips?.includes(clip.id)
                      ? selectedClips.filter(id => id !== clip.id)
                      : [...(selectedClips || []), clip.id];
                    onClipSelect(newSelection);
                  }
                }}
              >
                <ClipCard clip={clip} />
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};
