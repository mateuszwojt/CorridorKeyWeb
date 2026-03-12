"use client";

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Film, Upload, Play, Settings } from 'lucide-react';

interface WelcomeScreenProps {
  onUploadClick?: () => void;
  onExportClick?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ 
  onUploadClick,
  onExportClick 
}) => {
  return (
    <div className="flex-1 flex items-center justify-center bg-[#141300]">
      <Card className="w-full max-w-2xl bg-[#1A1900] border-[#2A2910] rounded-none p-8">
        <div className="text-center space-y-6">
          {/* Logo */}
          <div className="mb-8">
            <h1 
              className="text-4xl font-bold tracking-wider mb-2"
              style={{ 
                fontFamily: '"Gagarin", "Open Sans", sans-serif',
                color: 'var(--primary)',
                letterSpacing: '0.3em'
              }}
            >
              CORRIDORKEY
            </h1>
            <p className="text-[#999980] text-sm tracking-wider">
              AI GREEN SCREEN KEYER
            </p>
          </div>

          {/* Welcome Message */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-[#E0E0E0]">
              Welcome to Corridor Key
            </h2>
            <p className="text-[#999980] max-w-md mx-auto">
              Get started by adding video files or images to begin the AI-powered keying process. 
              Drag and drop files into the input tray or click the add button below.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <Button
              onClick={onUploadClick}
              className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none px-6 py-3"
            >
              <Upload className="h-5 w-5 mr-2" />
              Add Files
            </Button>
            
            <Button
              variant="outline"
              onClick={onExportClick}
              className="h-20 flex-col bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
            >
              <Settings className="h-6 w-6 mb-2" />
              <span className="text-sm">Browse Projects</span>
            </Button>
            
            <Button
              variant="outline"
              className="h-20 flex-col bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
            >
              <Settings className="h-6 w-6 mb-2" />
              <span className="text-sm">Preferences</span>
            </Button>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 text-left">
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFF203] rounded-none flex items-center justify-center">
                <Play className="h-4 w-4 text-black" />
              </div>
              <h3 className="text-sm font-semibold text-[#E0E0E0]">AI-Powered Keying</h3>
              <p className="text-xs text-[#999980]">
                Advanced machine learning algorithms for precise green screen removal
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFF203] rounded-none flex items-center justify-center">
                <Film className="h-4 w-4 text-black" />
              </div>
              <h3 className="text-sm font-semibold text-[#E0E0E0]">Real-time Preview</h3>
              <p className="text-xs text-[#999980]">
                Side-by-side comparison of input and output with instant feedback
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="w-8 h-8 bg-[#FFF203] rounded-none flex items-center justify-center">
                <Settings className="h-4 w-4 text-black" />
              </div>
              <h3 className="text-sm font-semibold text-[#E0E0E0]">Professional Tools</h3>
              <p className="text-xs text-[#999980]">
                Industry-grade parameters and output formats for professional workflows
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
