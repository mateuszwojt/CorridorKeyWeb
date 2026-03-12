"use client";

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Play, Settings, Upload } from 'lucide-react';

export const ParameterPanel: React.FC = () => {
  return (
    <Card className="w-80 bg-[#1E1D13] border-[#2A2910] rounded-none">
      <ScrollArea className="h-[calc(100vh-8rem)]">
        <div className="p-4 space-y-4">
          {/* Alpha Generation Section */}
          <div>
            <h3 className="text-xs font-semibold text-[#999980] tracking-wider mb-3">
              ALPHA GENERATION
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">Model</label>
                <select className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-3 py-2 rounded-none">
                  <option>SAM 2 Large</option>
                  <option>SAM 2 Base</option>
                  <option>SAM 2 Small</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">
                  Refinement Steps: <span className="text-[#FFF203]">5</span>
                </label>
                <Slider
                  defaultValue={[5]}
                  max={10}
                  min={1}
                  step={1}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">
                  Detail Threshold: <span className="text-[#FFF203]">0.5</span>
                </label>
                <Slider
                  defaultValue={[0.5]}
                  max={1}
                  min={0}
                  step={0.1}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          {/* Tracking Section */}
          <div>
            <h3 className="text-xs font-semibold text-[#999980] tracking-wider mb-3">
              TRACKING
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">Tracker Model</label>
                <select className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-3 py-2 rounded-none">
                  <option>xMem</option>
                  <option>DeAOT</option>
                </select>
              </div>
              
              <Button
                variant="outline"
                className="w-full bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
              >
                <Settings className="h-4 w-4 mr-2" />
                Track Annotations
              </Button>
            </div>
          </div>

          {/* Output Configuration */}
          <div>
            <h3 className="text-xs font-semibold text-[#999980] tracking-wider mb-3">
              OUTPUT CONFIGURATION
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">Format</label>
                <select className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-3 py-2 rounded-none">
                  <option>ProRes 4444</option>
                  <option>PNG Sequence</option>
                  <option>EXR Sequence</option>
                </select>
              </div>
              
              <div>
                <label className="text-sm text-[#E0E0E0] block mb-2">Color Space</label>
                <select className="w-full bg-[#2A2910] border border-[#454430] text-[#E0E0E0] px-3 py-2 rounded-none">
                  <option>sRGB</option>
                  <option>Rec.709</option>
                  <option>ACEScg</option>
                </select>
              </div>
              
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="preserveAlpha" className="bg-[#2A2910] border-[#454430]" />
                <label htmlFor="preserveAlpha" className="text-sm text-[#E0E0E0]">
                  Preserve original alpha
                </label>
              </div>
            </div>
          </div>

          {/* Advanced Tools */}
          <div>
            <h3 className="text-xs font-semibold text-[#999980] tracking-wider mb-3">
              ADVANCED TOOLS
            </h3>
            
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
              >
                <Play className="h-4 w-4 mr-2" />
                GVM AUTO
              </Button>
              
              <Button
                variant="outline"
                className="w-full bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
              >
                <Play className="h-4 w-4 mr-2" />
                VIDEOMAMA
              </Button>
              
              <Button
                variant="outline"
                className="w-full bg-[#2A2910] border-[#454430] text-[#E0E0E0] hover:bg-[#3A3920] hover:border-[#FFF203] hover:text-[#FFF203] rounded-none"
              >
                <Upload className="h-4 w-4 mr-2" />
                Import AlphaHint
              </Button>
            </div>
          </div>
        </div>
      </ScrollArea>
    </Card>
  );
};
