"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Play, Square, AlertTriangle } from 'lucide-react';

interface StatusBarProps {
  isProcessing?: boolean;
  progress?: number;
  currentFrame?: number;
  totalFrames?: number;
  elapsedTime?: string;
  eta?: string;
  onRunClick?: () => void;
  onStopClick?: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  isProcessing = false,
  progress = 0,
  currentFrame = 0,
  totalFrames = 1200,
  elapsedTime = "00:00",
  eta = "00:00",
  onRunClick,
  onStopClick
}) => {
  return (
    <div 
      className="flex items-center justify-between px-4 py-3 border-t border-[#2A2910]"
      style={{ backgroundColor: 'var(--status-bar)' }}
    >
      {/* Left side - Progress and timing */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <Progress value={progress} className="w-32 h-2" />
          <span className="text-sm text-[#E0E0E0]">
            {currentFrame} / {totalFrames} frames
          </span>
        </div>
        <div className="flex items-center space-x-4 text-[#999980]">
          <span className="text-xs">Elapsed: {elapsedTime}</span>
          <span className="text-xs">ETA: {eta}</span>
        </div>
      </div>

      {/* Right side - Run/Stop controls */}
      <div className="flex items-center space-x-3">
        {isProcessing && (
          <AlertTriangle className="h-4 w-4 text-orange-400" />
        )}
        <Button
          onClick={isProcessing ? onStopClick : onRunClick}
          disabled={!isProcessing && progress === 0}
          className={`${
            isProcessing 
              ? 'bg-red-600 hover:bg-red-700 text-white' 
              : 'bg-[#FFF203] text-black hover:bg-[#FFFF66]'
          } rounded-none px-4 py-2 font-semibold`}
        >
          {isProcessing ? 'STOP' : 'RUN'}
        </Button>
      </div>
    </div>
  );
};
