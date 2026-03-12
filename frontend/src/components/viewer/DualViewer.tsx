"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

export const DualViewer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(120);

  return (
    <div className="flex-1 flex flex-col bg-[#141300]">
      {/* Main Viewer Area */}
      <div className="flex-1 flex">
        {/* Input Viewer */}
        <Card className="flex-1 m-2 bg-[#1A1900] border-[#2A2910] rounded-none">
          <div className="p-2 border-b border-[#2A2910]">
            <h3 className="text-sm font-semibold text-[#999980] tracking-wider">INPUT</h3>
          </div>
          <div className="relative aspect-video bg-black m-2 flex items-center justify-center">
            <div className="text-gray-500">
              <div className="w-16 h-16 mx-auto mb-2 border-2 border-gray-600 rounded" />
              <p className="text-sm">No media loaded</p>
            </div>
          </div>
        </Card>

        {/* Output Viewer */}
        <Card className="flex-1 m-2 bg-[#1A1900] border-[#2A2910] rounded-none">
          <div className="p-2 border-b border-[#2A2910] flex justify-between items-center">
            <h3 className="text-sm font-semibold text-[#999980] tracking-wider">OUTPUT</h3>
            <Tabs defaultValue="comp" className="w-auto">
              <TabsList className="grid w-full grid-cols-3 bg-[#2A2910] border-0 rounded-none h-6">
                <TabsTrigger value="comp" className="text-xs px-2 py-0 rounded-none data-[state=active]:bg-[#FFF203] data-[state=active]:text-black">COMP</TabsTrigger>
                <TabsTrigger value="alpha" className="text-xs px-2 py-0 rounded-none data-[state=active]:bg-[#FFF203] data-[state=active]:text-black">ALPHA</TabsTrigger>
                <TabsTrigger value="clean" className="text-xs px-2 py-0 rounded-none data-[state=active]:bg-[#FFF203] data-[state=active]:text-black">CLEAN</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="relative aspect-video bg-black m-2 flex items-center justify-center">
            <div className="text-gray-500">
              <div className="w-16 h-16 mx-auto mb-2 border-2 border-gray-600 rounded" />
              <p className="text-sm">No output available</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Frame Scrubber */}
      <Card className="mx-2 mb-2 bg-[#1A1900] border-[#2A2910] rounded-none">
        <div className="p-3">
          <div className="flex items-center space-x-3 mb-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none h-8 w-8 p-0"
            >
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsPlaying(!isPlaying)}
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none h-8 w-8 p-0"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none h-8 w-8 p-0"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
            
            <div className="flex-1 flex items-center space-x-2">
              <Slider
                value={[currentFrame]}
                onValueChange={(value) => setCurrentFrame(value[0])}
                max={totalFrames}
                step={1}
                className="flex-1"
              />
              <span className="text-sm text-[#E0E0E0] min-w-[80px] text-right">
                {currentFrame + 1} / {totalFrames}
              </span>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none h-8 w-8 p-0"
            >
              <Volume2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
