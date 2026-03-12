"use client";

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, Film, FileText, Calendar, MoreHorizontal, Eye } from 'lucide-react';
import Link from 'next/link';

interface ExportItem {
  id: string;
  name: string;
  format: string;
  size: string;
  status: 'completed' | 'processing' | 'error';
  createdAt: string;
  completedAt?: string;
  clipId: string;
  downloadUrl?: string;
}

export default function ExportsPage() {
  const [exports, setExports] = useState<ExportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadExports = async () => {
      try {
        // Mock data for demonstration
        const mockExports: ExportItem[] = [
          {
            id: 'export-1',
            name: 'interview_01_comp.mp4',
            format: 'ProRes 4444',
            size: '2.4 GB',
            status: 'completed',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
            completedAt: new Date(Date.now() - 1800000).toISOString(),
            clipId: 'clip-1',
            downloadUrl: '/api/export/export-1/download'
          },
          {
            id: 'export-2',
            name: 'broll_02_matte.exr',
            format: 'EXR Sequence',
            size: '856 MB',
            status: 'completed',
            createdAt: new Date(Date.now() - 7200000).toISOString(),
            completedAt: new Date(Date.now() - 5400000).toISOString(),
            clipId: 'clip-2',
            downloadUrl: '/api/export/export-2/download'
          },
          {
            id: 'export-3',
            name: 'product_shot_fg.png',
            format: 'PNG Sequence',
            size: '124 MB',
            status: 'processing',
            createdAt: new Date(Date.now() - 1800000).toISOString(),
            clipId: 'clip-3'
          }
        ];
        
        setExports(mockExports);
      } catch (error) {
        console.error('Failed to load exports:', error);
      } finally {
        setLoading(false);
      }
    };

    loadExports();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500 text-white';
      case 'processing': return 'bg-blue-500 text-white';
      case 'error': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const handleDownload = async (exportId: string, downloadUrl: string) => {
    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) {
        throw new Error('Download failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export_${exportId}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download error:', error);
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
            <FileText className="h-5 w-5 text-[#FFF203]" />
            <h1 className="text-xl font-bold text-[#E0E0E0]">Exports</h1>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-[#999980]">
          <span>Completed:</span>
          <span className="text-[#E0E0E0]">{exports.filter(exp => exp.status === 'completed').length}</span>
          <span className="ml-4">Processing:</span>
          <span className="text-[#E0E0E0]">{exports.filter(exp => exp.status === 'processing').length}</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="text-[#999980]">Loading exports...</div>
            </div>
          ) : exports.length === 0 ? (
            <Card className="bg-[#1A1900] border-[#2A2910] rounded-none p-12">
              <div className="text-center">
                <FileText className="h-16 w-16 text-[#999980] mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-[#E0E0E0] mb-2">
                  No Exports Yet
                </h2>
                <p className="text-[#999980] mb-6">
                  Complete processing jobs to see exports here
                </p>
                <Link href="/processing">
                  <Button className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none">
                    View Processing
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {exports.map((exportItem) => (
                <Card key={exportItem.id} className="bg-[#1A1900] border-[#2A2910] rounded-none p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="flex items-center space-x-3">
                        <Film className="h-8 w-8 text-[#FFF203]" />
                        <div>
                          <h3 className="text-lg font-semibold text-[#E0E0E0]">
                            {exportItem.name}
                          </h3>
                          <div className="flex items-center space-x-4 text-sm text-[#999980]">
                            <span>{exportItem.format}</span>
                            <span>•</span>
                            <span>{exportItem.size}</span>
                            <span>•</span>
                            <span>Clip {exportItem.clipId}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <Badge className={`text-xs px-2 py-1 ${getStatusColor(exportItem.status)} border-0 rounded-none mb-2`}>
                          {exportItem.status.toUpperCase()}
                        </Badge>
                        <div className="text-sm text-[#999980]">
                          Created: {formatDateTime(exportItem.createdAt)}
                          {exportItem.completedAt && (
                            <div>Completed: {formatDateTime(exportItem.completedAt)}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {exportItem.status === 'completed' && exportItem.downloadUrl && (
                          <>
                            <Button 
                              onClick={() => handleDownload(exportItem.id, exportItem.downloadUrl!)}
                              className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Download
                            </Button>
                            <Button 
                              variant="ghost"
                              className="text-[#E0E0E0] hover:text-[#FFF203] hover:bg-[#2A2910] border-0 rounded-none"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        
                        {exportItem.status === 'processing' && (
                          <Button 
                            disabled
                            className="bg-[#2A2910] text-[#999980] border-[#454430] rounded-none"
                          >
                            Processing...
                          </Button>
                        )}
                        
                        <Button 
                          variant="ghost"
                          className="text-[#999980] hover:text-[#E0E0E0] hover:bg-[#2A2910] border-0 rounded-none"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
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
