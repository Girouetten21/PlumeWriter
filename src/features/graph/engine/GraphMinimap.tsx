import React, { useRef, useState } from 'react';
import { CanvasViewport, GraphNodeItem } from './graphEngineTypes';

interface GraphMinimapProps {
  nodes: GraphNodeItem[];
  viewport: CanvasViewport;
  containerWidth: number;
  containerHeight: number;
  onNavigate?: (canvasX: number, canvasY: number) => void;
}

export const GraphMinimap: React.FC<GraphMinimapProps> = ({
  nodes,
  viewport,
  containerWidth,
  containerHeight,
  onNavigate,
}) => {
  const mapWidth = 160;
  const mapHeight = 110;
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (nodes.length === 0 || containerWidth <= 0 || containerHeight <= 0) {
    return null;
  }

  // Calcular límites del grafo completo
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach((n) => {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  });

  // Expandir para incluir el viewport actual
  const currentViewLeft = -viewport.x / viewport.zoom;
  const currentViewTop = -viewport.y / viewport.zoom;
  const currentViewWidth = containerWidth / viewport.zoom;
  const currentViewHeight = containerHeight / viewport.zoom;

  minX = Math.min(minX, currentViewLeft) - 100;
  minY = Math.min(minY, currentViewTop) - 100;
  maxX = Math.max(maxX, currentViewLeft + currentViewWidth) + 100;
  maxY = Math.max(maxY, currentViewTop + currentViewHeight) + 100;

  const totalWidth = Math.max(maxX - minX, 200);
  const totalHeight = Math.max(maxY - minY, 200);

  const scale = Math.min(mapWidth / totalWidth, mapHeight / totalHeight);

  const toMiniX = (x: number) => (x - minX) * scale;
  const toMiniY = (y: number) => (y - minY) * scale;

  const handlePointerNavigate = (clientX: number, clientY: number) => {
    if (!onNavigate || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const clickX = Math.max(0, Math.min(clientX - rect.left, mapWidth));
    const clickY = Math.max(0, Math.min(clientY - rect.top, mapHeight));

    const targetCanvasX = clickX / scale + minX;
    const targetCanvasY = clickY / scale + minY;

    onNavigate(targetCanvasX, targetCanvasY);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    handlePointerNavigate(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.stopPropagation();
    handlePointerNavigate(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      e.stopPropagation();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      setIsDragging(false);
    }
  };

  return (
    <div
      ref={mapRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="w-[160px] h-[110px] bg-[#FFFDFA]/95 backdrop-blur-xs border border-[#E0DACF] rounded-2xl shadow-lg relative overflow-hidden cursor-crosshair select-none touch-none hover:shadow-xl transition-shadow"
      title="Minimapa — Arrastra o haz clic para desplazar la vista"
    >
      {/* Background Dots */}
      <div className="absolute inset-0 bg-radial from-[#EFECE6] to-[#FFFDFA] opacity-50 pointer-events-none" />

      {/* Mini Nodes */}
      {nodes.map((n) => {
        const mx = toMiniX(n.x);
        const my = toMiniY(n.y);
        const mw = Math.max(n.width * scale, 4);
        const mh = Math.max(n.height * scale, 3);
        const isEntity = n.type === 'entity';

        return (
          <div
            key={n.id}
            style={{
              position: 'absolute',
              left: `${mx}px`,
              top: `${my}px`,
              width: `${mw}px`,
              height: `${mh}px`,
            }}
            className={`rounded-xs ${
              isEntity ? 'bg-[#C86D51]' : 'bg-[#E6C762]'
            } shadow-2xs opacity-80 pointer-events-none`}
          />
        );
      })}

      {/* Current Viewport Frame Rectangle */}
      <div
        style={{
          position: 'absolute',
          left: `${toMiniX(currentViewLeft)}px`,
          top: `${toMiniY(currentViewTop)}px`,
          width: `${currentViewWidth * scale}px`,
          height: `${currentViewHeight * scale}px`,
        }}
        className="border-2 border-[#2C221E] bg-[#2C221E]/15 rounded-sm pointer-events-none shadow-xs"
      />
    </div>
  );
};
