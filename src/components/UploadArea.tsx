import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, Loader2 } from 'lucide-react';

interface UploadAreaProps {
  onUpload: (dataUrl: string) => void;
  isLoading: boolean;
}

export function UploadArea({ onUpload, isLoading }: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result && typeof event.target.result === 'string') {
        onUpload(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  }, [onUpload]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [processFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  }, [processFile]);

  return (
    <div
      className={`relative w-full max-w-2xl mx-auto rounded-3xl border-2 border-dashed transition-all duration-300 ease-in-out p-12 text-center
        ${isDragging ? 'border-primary bg-primary/5 scale-102' : 'border-neutral-300 hover:border-neutral-400 bg-white/50 hover:bg-neutral-50'}
        ${isLoading ? 'opacity-50 pointer-events-none' : ''}
      `}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        disabled={isLoading}
      />
      
      <div className="flex flex-col items-center justify-center space-y-6 pointer-events-none">
        {isLoading ? (
          <div className="bg-primary/10 p-6 rounded-full animate-pulse">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
        ) : (
          <div className="bg-neutral-100 p-6 rounded-full">
            <ImageIcon className="w-12 h-12 text-neutral-500" />
          </div>
        )}
        
        <div className="space-y-2">
          <h3 className="text-2xl font-semibold tracking-tight text-neutral-900">
            {isLoading ? 'AI is analyzing your logo...' : 'Upload your logo'}
          </h3>
          <p className="text-neutral-500 max-w-sm mx-auto">
            {isLoading 
              ? 'Our AI is extracting colors, finding the perfect merch, and generating photorealistic scenes.'
              : 'Drag & drop your PNG logo, or click to browse. We recommend an image with a transparent background.'}
          </p>
        </div>
      </div>
    </div>
  );
}
