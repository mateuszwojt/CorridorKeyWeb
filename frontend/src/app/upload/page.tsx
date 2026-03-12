"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/upload/FileUpload';
import { ArrowLeft, Upload, Film, Image, FolderPlus } from 'lucide-react';
import Link from 'next/link';
import { ClipEntry } from '@/lib/api';

export default function UploadPage() {
  const [currentProject, setCurrentProject] = useState<string>('default-project');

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
            <Upload className="h-5 w-5 text-[#FFF203]" />
            <h1 className="text-xl font-bold text-[#E0E0E0]">Upload Media</h1>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-[#999980]">
          <span>GPU:</span>
          <span className="text-[#E0E0E0]">RTX 4090</span>
          <span className="ml-4">VRAM:</span>
          <span className="text-[#E0E0E0]">24GB</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto">
          {/* Project Selection */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#E0E0E0] mb-1">
                  Current Project
                </h3>
                <p className="text-sm text-[#999980]">
                  Files will be added to the selected project
                </p>
              </div>
              <Button className="bg-[#2A2910] text-[#E0E0E0] hover:bg-[#3A3920] hover:text-[#FFF203] border-[#454430] rounded-none">
                <FolderPlus className="h-4 w-4 mr-2" />
                New Project
              </Button>
            </div>
          </Card>

          {/* Upload Area */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-8 mb-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-[#E0E0E0] mb-2">
                Add Media Files
              </h2>
              <p className="text-[#999980]">
                Upload videos or images to begin the AI-powered keying process
              </p>
            </div>

            <FileUpload 
              projectId={currentProject}
              onUploadComplete={(clip: ClipEntry) => {
                console.log('Upload complete:', clip);
              }}
              onUploadError={(error: string) => {
                console.error('Upload error:', error);
              }}
            />
          </Card>

          {/* Supported Formats */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
            <h3 className="text-lg font-semibold text-[#E0E0E0] mb-4">
              Supported Formats
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <Film className="h-5 w-5 text-[#FFF203]" />
                  <h4 className="font-medium text-[#E0E0E0]">Video Formats</h4>
                </div>
                <ul className="text-sm text-[#999980] space-y-1">
                  <li>• MP4, MOV, AVI, MKV</li>
                  <li>• ProRes, DNxHD, CineForm</li>
                  <li>• H.264, H.265, AV1</li>
                  <li>• Up to 8K resolution</li>
                </ul>
              </div>
              
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <Image className="h-5 w-5 text-[#FFF203]" />
                  <h4 className="font-medium text-[#E0E0E0]">Image Formats</h4>
                </div>
                <ul className="text-sm text-[#999980] space-y-1">
                  <li>• PNG, JPG, JPEG</li>
                  <li>• TIFF, TIF</li>
                  <li>• EXR (16/32-bit)</li>
                  <li>• PSD (flattened)</li>
                </ul>
              </div>
            </div>

            <div className="mt-6 p-4 bg-[#2A2910] rounded-none">
              <p className="text-sm text-[#E0E0E0]">
                <strong>Tip:</strong> For best results, use high-quality source footage with good lighting and a clean green screen background.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
