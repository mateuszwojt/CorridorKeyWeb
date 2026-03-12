"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Settings, HelpCircle } from 'lucide-react';
import { GPUInfo } from '@/lib/api';

interface HeaderProps {
  gpuInfo?: GPUInfo;
}

export const Header: React.FC<HeaderProps> = ({ gpuInfo }) => {
  return (
    <header 
      className="flex items-center justify-between px-4 py-2 border-b border-[#2A2910]"
      style={{ backgroundColor: 'var(--menu-bar)' }}
    >
      <div className="flex items-center space-x-4">
        <h1 
          className="text-xl font-bold tracking-wider"
          style={{ 
            fontFamily: '"Gagarin", "Open Sans", sans-serif',
            color: 'var(--primary)',
            letterSpacing: '0.2em'
          }}
        >
          CORRIDORKEY
        </h1>
        <div className="flex items-center space-x-2 text-sm text-[#999980]">
          <span>GPU:</span>
          <span className="text-[#E0E0E0]">{gpuInfo?.gpu || 'RTX 4090'}</span>
          <span className="ml-4">VRAM:</span>
          <span className="text-[#E0E0E0]">{gpuInfo?.vramTotal || '??'}GB</span>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        <Button 
          variant="ghost" 
          size="sm"
          className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none"
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
        <Button 
          variant="ghost" 
          size="sm"
          className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
};
