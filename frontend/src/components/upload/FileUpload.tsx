"use client";

import React, { useState, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Upload, X, Film, Image as ImageIcon, AlertCircle, CheckCircle } from 'lucide-react';
import { api, ClipEntry } from '@/lib/api';

interface FileUploadProps {
  projectId: string;
  onUploadComplete?: (clip: ClipEntry) => void;
  onUploadError?: (error: string) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
}

interface UploadProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
  clip?: ClipEntry;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  projectId,
  onUploadComplete,
  onUploadError,
  maxFiles = 10,
  acceptedTypes = ['video/*', 'image/*']
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(async (upload: UploadProgress) => {
    try {
      // Update status to uploading
      setUploads(prev => prev.map(u => 
        u.file === upload.file 
          ? { ...u, status: 'uploading', progress: 0 }
          : u
      ));

      // Create FormData with progress tracking
      const formData = new FormData();
      formData.append('file', upload.file);
      formData.append('projectId', projectId);

      // Use XMLHttpRequest for progress tracking
      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploads(prev => prev.map(u => 
            u.file === upload.file 
              ? { ...u, progress }
              : u
          ));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          try {
            const clip: ClipEntry = JSON.parse(xhr.responseText);
            setUploads(prev => prev.map(u => 
              u.file === upload.file 
                ? { ...u, status: 'complete', progress: 100, clip }
                : u
            ));
            onUploadComplete?.(clip);
          } catch {
            setUploads(prev => prev.map(u => 
              u.file === upload.file 
                ? { ...u, status: 'error', error: 'Failed to parse response' }
                : u
            ));
            onUploadError?.('Upload failed');
          }
        } else {
          const errorMessage = xhr.statusText || 'Upload failed';
          setUploads(prev => prev.map(u => 
            u.file === upload.file 
              ? { ...u, status: 'error', error: errorMessage }
              : u
          ));
          onUploadError?.(errorMessage);
        }
      });

      xhr.addEventListener('error', () => {
        setUploads(prev => prev.map(u => 
          u.file === upload.file 
            ? { ...u, status: 'error', error: 'Network error' }
            : u
        ));
        onUploadError?.('Network error');
      });

      xhr.open('POST', `${api['baseUrl']}/clips/upload`);
      xhr.send(formData);

    } catch {
      setUploads(prev => prev.map(u => 
        u.file === upload.file 
          ? { ...u, status: 'error', error: 'Upload failed' }
          : u
      ));
      onUploadError?.('Upload failed');
    }
  }, [projectId, onUploadComplete, onUploadError]);

  const handleFiles = useCallback(async (files: File[]) => {
    // Filter by accepted types
    const validFiles = files.filter(file => {
      const isValidType = acceptedTypes.some(type => {
        if (type.endsWith('/*')) {
          return file.type.startsWith(type.slice(0, -2));
        }
        return file.type === type;
      });
      
      return isValidType && file.size > 0;
    });

    if (validFiles.length === 0) {
      onUploadError?.('No valid files selected');
      return;
    }

    if (uploads.length + validFiles.length > maxFiles) {
      onUploadError?.(`Maximum ${maxFiles} files allowed`);
      return;
    }

    // Add files to upload queue
    const newUploads: UploadProgress[] = validFiles.map(file => ({
      file,
      progress: 0,
      status: 'pending'
    }));

    setUploads(prev => [...prev, ...newUploads]);

    // Start uploads
    for (const upload of newUploads) {
      await uploadFile(upload);
    }
  }, [acceptedTypes, uploads.length, maxFiles, onUploadError, uploadFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, [handleFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    handleFiles(files);
  }, [handleFiles]);

  const removeUpload = (index: number) => {
    setUploads(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusIcon = (status: UploadProgress['status']) => {
    switch (status) {
      case 'pending': return <Upload className="h-4 w-4" />;
      case 'uploading': return <Upload className="h-4 w-4 animate-pulse" />;
      case 'processing': return <AlertCircle className="h-4 w-4 animate-pulse" />;
      case 'complete': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusColor = (status: UploadProgress['status']) => {
    switch (status) {
      case 'pending': return 'bg-gray-500';
      case 'uploading': return 'bg-blue-500';
      case 'processing': return 'bg-orange-500';
      case 'complete': return 'bg-green-500';
      case 'error': return 'bg-red-500';
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <Card
        className={`border-2 border-dashed rounded-none transition-colors ${
          isDragOver 
            ? 'border-[#FFF203] bg-[#2A2910]' 
            : 'border-[#454430] bg-[#1A1900]'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="p-8 text-center">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 bg-[#2A2910] rounded-none flex items-center justify-center">
              <Upload className="h-8 w-8 text-[#E0E0E0]" />
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-[#E0E0E0] mb-2">
                Drop files here or click to browse
              </h3>
              <p className="text-sm text-[#999980] mb-4">
                Supported formats: MP4, MOV, AVI, PNG, JPG, EXR (Max {formatFileSize(5 * 1024 * 1024 * 1024)})
              </p>
            </div>

            <Button
              onClick={() => fileInputRef.current?.click()}
              className="bg-[#FFF203] text-black hover:bg-[#FFFF66] rounded-none"
            >
              Select Files
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={acceptedTypes.join(',')}
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        </div>
      </Card>

      {/* Upload Progress */}
      {uploads.length > 0 && (
        <Card className="bg-[#1A1900] border-[#2A2910] rounded-none">
          <div className="p-4">
            <h4 className="text-sm font-semibold text-[#E0E0E0] mb-3">
              Upload Progress ({uploads.length}/{maxFiles})
            </h4>
            
            <div className="space-y-3">
              {uploads.map((upload, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-[#141300] rounded-none">
                  {/* File Icon */}
                  <div className="flex-shrink-0">
                    {upload.file.type.startsWith('video/') ? (
                      <Film className="h-8 w-8 text-[#999980]" />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-[#999980]" />
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-[#E0E0E0] truncate">
                        {upload.file.name}
                      </p>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary" className={`${getStatusColor(upload.status)} text-white border-0 rounded-none text-xs`}>
                          {upload.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUpload(index)}
                          className="text-[#999980] hover:text-[#E0E0E0] h-6 w-6 p-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-[#999980]">
                        {formatFileSize(upload.file.size)}
                      </span>
                      {upload.status === 'uploading' && (
                        <>
                          <span className="text-xs text-[#999980]">•</span>
                          <span className="text-xs text-[#FFF203]">
                            {upload.progress}%
                          </span>
                        </>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {(upload.status === 'uploading' || upload.status === 'processing') && (
                      <div className="mt-2">
                        <Progress 
                          value={upload.progress} 
                          className="h-1"
                        />
                      </div>
                    )}

                    {/* Error Message */}
                    {upload.error && (
                      <p className="text-xs text-red-400 mt-1">
                        {upload.error}
                      </p>
                    )}
                  </div>

                  {/* Status Icon */}
                  <div className="flex-shrink-0">
                    {getStatusIcon(upload.status)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
