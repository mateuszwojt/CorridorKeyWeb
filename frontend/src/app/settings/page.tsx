"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Settings, Cpu, HardDrive, Zap, Globe, Shield } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    processing: {
      gpuAcceleration: true,
      maxConcurrentJobs: 2,
      memoryLimit: '16GB',
      autoSave: true
    },
    export: {
      defaultFormat: 'prores4444',
      quality: 'high',
      colorSpace: 'srgb',
      preserveAlpha: true
    },
    ui: {
      theme: 'dark',
      language: 'en',
      autoHidePanels: false,
      showTooltips: true
    },
    advanced: {
      enableDebugMode: false,
      logLevel: 'info',
      cacheSize: '10GB',
      tempDirectory: '/tmp/corridorkey'
    }
  });

  const handleSettingChange = (category: string, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category as keyof typeof prev],
        [key]: value
      }
    }));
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
            <Settings className="h-5 w-5 text-[#FFF203]" />
            <h1 className="text-xl font-bold text-[#E0E0E0]">Settings</h1>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none">
            Save Settings
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Processing Settings */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Cpu className="h-5 w-5 text-[#FFF203]" />
              <h2 className="text-lg font-semibold text-[#E0E0E0]">Processing</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">GPU Acceleration</div>
                  <div className="text-sm text-[#999980]">Use GPU for faster processing</div>
                </div>
                <Button
                  variant={settings.processing.gpuAcceleration ? "default" : "outline"}
                  className={`rounded-none ${
                    settings.processing.gpuAcceleration 
                      ? "bg-[#FFF203] text-black" 
                      : "bg-[#2A2910] text-[#E0E0E0] border-[#454430]"
                  }`}
                  onClick={() => handleSettingChange('processing', 'gpuAcceleration', !settings.processing.gpuAcceleration)}
                >
                  {settings.processing.gpuAcceleration ? 'ON' : 'OFF'}
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Max Concurrent Jobs</div>
                  <div className="text-sm text-[#999980]">Number of jobs to process simultaneously</div>
                </div>
                <select 
                  value={settings.processing.maxConcurrentJobs}
                  onChange={(e) => handleSettingChange('processing', 'maxConcurrentJobs', parseInt(e.target.value))}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={4}>4</option>
                  <option value={8}>8</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Memory Limit</div>
                  <div className="text-sm text-[#999980]">Maximum memory usage per job</div>
                </div>
                <select 
                  value={settings.processing.memoryLimit}
                  onChange={(e) => handleSettingChange('processing', 'memoryLimit', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="8GB">8GB</option>
                  <option value="16GB">16GB</option>
                  <option value="32GB">32GB</option>
                  <option value="64GB">64GB</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Auto-save Projects</div>
                  <div className="text-sm text-[#999980]">Automatically save project changes</div>
                </div>
                <Button
                  variant={settings.processing.autoSave ? "default" : "outline"}
                  className={`rounded-none ${
                    settings.processing.autoSave 
                      ? "bg-[#FFF203] text-black" 
                      : "bg-[#2A2910] text-[#E0E0E0] border-[#454430]"
                  }`}
                  onClick={() => handleSettingChange('processing', 'autoSave', !settings.processing.autoSave)}
                >
                  {settings.processing.autoSave ? 'ON' : 'OFF'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Export Settings */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
            <div className="flex items-center space-x-2 mb-4">
              <HardDrive className="h-5 w-5 text-[#FFF203]" />
              <h2 className="text-lg font-semibold text-[#E0E0E0]">Export</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Default Format</div>
                  <div className="text-sm text-[#999980]">Default export format</div>
                </div>
                <select 
                  value={settings.export.defaultFormat}
                  onChange={(e) => handleSettingChange('export', 'defaultFormat', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="prores4444">ProRes 4444</option>
                  <option value="prores422">ProRes 422</option>
                  <option value="png-sequence">PNG Sequence</option>
                  <option value="exr-sequence">EXR Sequence</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Quality</div>
                  <div className="text-sm text-[#999980]">Default export quality</div>
                </div>
                <select 
                  value={settings.export.quality}
                  onChange={(e) => handleSettingChange('export', 'quality', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="lossless">Lossless</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Color Space</div>
                  <div className="text-sm text-[#999980]">Default color space</div>
                </div>
                <select 
                  value={settings.export.colorSpace}
                  onChange={(e) => handleSettingChange('export', 'colorSpace', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="srgb">sRGB</option>
                  <option value="rec709">Rec.709</option>
                  <option value="acescg">ACEScg</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Preserve Alpha</div>
                  <div className="text-sm text-[#999980]">Include alpha channel in exports</div>
                </div>
                <Button
                  variant={settings.export.preserveAlpha ? "default" : "outline"}
                  className={`rounded-none ${
                    settings.export.preserveAlpha 
                      ? "bg-[#FFF203] text-black" 
                      : "bg-[#2A2910] text-[#E0E0E0] border-[#454430]"
                  }`}
                  onClick={() => handleSettingChange('export', 'preserveAlpha', !settings.export.preserveAlpha)}
                >
                  {settings.export.preserveAlpha ? 'ON' : 'OFF'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Advanced Settings */}
          <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Zap className="h-5 w-5 text-[#FFF203]" />
              <h2 className="text-lg font-semibold text-[#E0E0E0]">Advanced</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Debug Mode</div>
                  <div className="text-sm text-[#999980]">Enable debug logging and features</div>
                </div>
                <Button
                  variant={settings.advanced.enableDebugMode ? "default" : "outline"}
                  className={`rounded-none ${
                    settings.advanced.enableDebugMode 
                      ? "bg-[#FFF203] text-black" 
                      : "bg-[#2A2910] text-[#E0E0E0] border-[#454430]"
                  }`}
                  onClick={() => handleSettingChange('advanced', 'enableDebugMode', !settings.advanced.enableDebugMode)}
                >
                  {settings.advanced.enableDebugMode ? 'ON' : 'OFF'}
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Log Level</div>
                  <div className="text-sm text-[#999980]">Verbosity of logging</div>
                </div>
                <select 
                  value={settings.advanced.logLevel}
                  onChange={(e) => handleSettingChange('advanced', 'logLevel', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="error">Error</option>
                  <option value="warn">Warning</option>
                  <option value="info">Info</option>
                  <option value="debug">Debug</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-[#E0E0E0]">Cache Size</div>
                  <div className="text-sm text-[#999980]">Maximum disk cache size</div>
                </div>
                <select 
                  value={settings.advanced.cacheSize}
                  onChange={(e) => handleSettingChange('advanced', 'cacheSize', e.target.value)}
                  className="bg-[#2A2910] text-[#E0E0E0] border-[#454430] rounded-none px-3 py-1"
                >
                  <option value="1GB">1GB</option>
                  <option value="5GB">5GB</option>
                  <option value="10GB">10GB</option>
                  <option value="50GB">50GB</option>
                </select>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
