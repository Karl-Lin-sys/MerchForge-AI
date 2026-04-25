import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Transformer } from 'react-konva';
import useImage from 'use-image';
import { Download } from 'lucide-react';
import Konva from 'konva';

interface MockupCanvasProps {
  baseImageUrl: string;
  logoUrl: string;
  itemName: string;
  initialPlacement: {
    x: number;
    y: number;
    width: number;
  };
}

export function MockupCanvas({ baseImageUrl, logoUrl, itemName, initialPlacement }: MockupCanvasProps) {
  const [baseImage, baseStatus] = useImage(baseImageUrl, 'anonymous');
  const [logoImage, logoStatus] = useImage(logoUrl, 'anonymous');
  
  const stageRef = useRef<Konva.Stage>(null);
  const logoRef = useRef<Konva.Image>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isSelected, setIsSelected] = useState(false);
  const [canvasSize, setCanvasSize] = useState(600); // Default, updated by resize observer

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        // Keep it square based on width
        setCanvasSize(entries[0].contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Calculate scaling for the base image to fit canvas
  const scale = baseImage ? Math.min(canvasSize / baseImage.width, canvasSize / baseImage.height) : 1;
  const startX = baseImage ? (canvasSize - baseImage.width * scale) / 2 : 0;
  const startY = baseImage ? (canvasSize - baseImage.height * scale) / 2 : 0;

  // Initialize logo placement
  const [logoProps, setLogoProps] = useState({ x: 0, y: 0, width: 0, height: 0, rotation: 0 });
  const initialized = useRef(false);

  useEffect(() => {
    if (baseImage && logoImage && !initialized.current) {
      // Base image dimensions in canvas
      const bgW = baseImage.width * scale;
      const bgH = baseImage.height * scale;
      
      // Calculate target logo dimensions based on AI percentage
      const targetLogoWidth = bgW * (initialPlacement.width / 100);
      const originalLogoRatio = logoImage.width / logoImage.height;
      const targetLogoHeight = targetLogoWidth / originalLogoRatio;

      // Calculate target center coords
      const targetCenterX = startX + bgW * (initialPlacement.x / 100);
      const targetCenterY = startY + bgH * (initialPlacement.y / 100);

      // Konva groups/images are positioned from top-left by default, 
      // but we want offset so it scales/rotates from center
      setLogoProps({
        x: targetCenterX,
        y: targetCenterY,
        width: targetLogoWidth,
        height: targetLogoHeight,
        rotation: 0
      });
      initialized.current = true;
    }
  }, [baseImage, logoImage, scale, startX, startY, initialPlacement]);

  useEffect(() => {
    if (isSelected && trRef.current && logoRef.current) {
      trRef.current.nodes([logoRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const handleDownload = () => {
    if (!stageRef.current) return;
    
    // Deselect before download so transformer bounding box doesn't show
    setIsSelected(false);
    
    setTimeout(() => {
      if (stageRef.current) {
        const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
        const link = document.createElement("a");
        link.download = `mockup-${itemName.replace(/\s+/g, '-').toLowerCase()}.png`;
        link.href = uri;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    }, 50); // slight delay to allow re-render
  };

  const isLoaded = baseStatus === 'loaded' && logoStatus === 'loaded';

  return (
    <div className="flex flex-col space-y-4 w-full" ref={containerRef}>
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm outline outline-1 outline-neutral-200">
        {!isLoaded ? (
          <div 
            style={{ width: canvasSize, height: canvasSize }} 
            className="flex items-center justify-center bg-neutral-50"
          >
            <div className="w-8 h-8 border-4 border-neutral-300 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <Stage 
            width={canvasSize} 
            height={canvasSize} 
            ref={stageRef}
            onMouseDown={(e) => {
              // deselect when clicked on empty area or base image
              const clickedOnEmpty = e.target === e.target.getStage() || e.target.name() === 'baseImage';
              if (clickedOnEmpty) setIsSelected(false);
            }}
          >
            <Layer>
              <KonvaImage
                name="baseImage"
                image={baseImage}
                x={startX}
                y={startY}
                width={baseImage ? baseImage.width * scale : 0}
                height={baseImage ? baseImage.height * scale : 0}
              />
              {initialized.current && (
                <KonvaImage
                  ref={logoRef}
                  image={logoImage}
                  x={logoProps.x}
                  y={logoProps.y}
                  width={logoProps.width}
                  height={logoProps.height}
                  rotation={logoProps.rotation}
                  offsetX={logoProps.width / 2}
                  offsetY={logoProps.height / 2}
                  draggable
                  onClick={() => setIsSelected(true)}
                  onTap={() => setIsSelected(true)}
                  onDragEnd={(e) => {
                    setLogoProps({
                      ...logoProps,
                      x: e.target.x(),
                      y: e.target.y(),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const node = logoRef.current;
                    if (!node) return;
                    
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    
                    setLogoProps({
                      ...logoProps,
                      x: node.x(),
                      y: node.y(),
                      width: node.width() * scaleX,
                      height: node.height() * scaleY,
                      rotation: node.rotation(),
                    });
                  }}
                />
              )}
              {isSelected && (
                <Transformer
                  ref={trRef}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (newBox.width < 20 || newBox.height < 20) {
                      return oldBox;
                    }
                    return newBox;
                  }}
                />
              )}
            </Layer>
          </Stage>
        )}
      </div>
      
      <div className="flex items-center justify-between px-2">
        <div>
          <h4 className="font-semibold text-neutral-900">{itemName}</h4>
          <p className="text-sm text-neutral-500 font-mono">Custom Mockup</p>
        </div>
        <button
          onClick={handleDownload}
          disabled={!isLoaded}
          className="flex items-center gap-2 bg-neutral-900 hover:bg-black text-white px-4 py-2 rounded-full font-medium text-sm transition-colors disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </div>
    </div>
  );
}
