import React from 'react';
import { Relationship } from '../../../types';
import { GraphEdgeItem, Point2D, Rect2D } from './graphEngineTypes';
import { getNodeIntersectionPoint, getCurvedEdgePath } from './graphMath';

interface CustomGraphEdgeProps {
  edge: GraphEdgeItem;
  sourceRect: Rect2D;
  targetRect: Rect2D;
  isSelected?: boolean;
  curveOffset?: number;
  onSelectEdge?: (edgeId: string) => void;
  onClickEdge?: (relationship: Relationship) => void;
  onDeleteEdge?: (edgeId: string) => void;
}

const CATEGORY_COLORS: Record<string, { stroke: string; bg: string; text: string }> = {
  Ally: { stroke: '#4D8055', bg: 'bg-[#EBF3EC]', text: 'text-[#2E5E35]' },
  Enemy: { stroke: '#C85151', bg: 'bg-[#FDF0F0]', text: 'text-[#992626]' },
  Rival: { stroke: '#D97724', bg: 'bg-[#FDF4EB]', text: 'text-[#8F480F]' },
  Mentor: { stroke: '#7F52A3', bg: 'bg-[#F4EEF8]', text: 'text-[#582F7A]' },
  Romantic: { stroke: '#D14B7A', bg: 'bg-[#FDF0F5]', text: 'text-[#8A254B]' },
  Family: { stroke: '#3A70B2', bg: 'bg-[#EDF4FD]', text: 'text-[#1F4C82]' },
  Other: { stroke: '#8C7E72', bg: 'bg-[#F5F2EC]', text: 'text-[#5E5247]' },
};

export const CustomGraphEdge = React.memo<CustomGraphEdgeProps>(
  ({
    edge,
    sourceRect,
    targetRect,
    isSelected,
    curveOffset = 0,
    onSelectEdge,
    onClickEdge,
    onDeleteEdge,
  }) => {
    const p1 = getNodeIntersectionPoint(sourceRect, targetRect);
    const p2 = getNodeIntersectionPoint(targetRect, sourceRect);

    const { path, midpoint } = getCurvedEdgePath(p1, p2, curveOffset);

    const colorConfig =
      CATEGORY_COLORS[edge.category] || CATEGORY_COLORS.Other;

    const strokeColor = colorConfig.stroke;
    const isEnemy = edge.category === 'Enemy';

    return (
      <g
        className="group cursor-pointer pointer-events-auto"
        onClick={(e) => {
          e.stopPropagation();
          onSelectEdge?.(edge.id);
          onClickEdge?.(edge.relationship);
        }}
      >
        {/* Invisible thicker path for easier hover and clicking */}
        <path
          d={path}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          className="cursor-pointer"
        />

        {/* Outer Selection / Hover Glow */}
        <path
          d={path}
          fill="none"
          stroke={isSelected ? '#C86D51' : strokeColor}
          strokeWidth={isSelected ? 6 : 4}
          strokeOpacity={isSelected ? 0.4 : 0}
          className="transition-[stroke,stroke-width,stroke-opacity] duration-150 group-hover:stroke-opacity-30"
        />

        {/* Main Connection SVG Path */}
        <path
          d={path}
          fill="none"
          stroke={isSelected ? '#C86D51' : strokeColor}
          strokeWidth={isSelected ? 3 : 2.2}
          strokeDasharray={isEnemy ? '6 4' : 'none'}
          markerEnd={`url(#arrow-${edge.category || 'Other'})`}
          className="transition-[stroke,stroke-width] duration-150 group-hover:stroke-width-[3px]"
        />

        {/* Central Relationship Badges */}
        <foreignObject
          x={midpoint.x - 100}
          y={midpoint.y - 25}
          width={200}
          height={50}
          className="overflow-visible pointer-events-none"
        >
          <div className="w-full h-full flex flex-col items-center justify-center pointer-events-auto select-none">
            <div
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-sm border flex items-center gap-1.5 transition-transform duration-150 group-hover:scale-110 ${
                colorConfig.bg
              } ${colorConfig.text} ${
                isSelected ? 'border-[#C86D51] ring-2 ring-[#C86D51]/30' : 'border-current/25'
              }`}
              title={`Relación: ${edge.label} ${edge.reverseLabel ? `↔ ${edge.reverseLabel}` : ''}`}
            >
              <span>{edge.label || edge.category}</span>
              {edge.reverseLabel && (
                <>
                  <span className="opacity-40">↔</span>
                  <span>{edge.reverseLabel}</span>
                </>
              )}
              {edge.actState && edge.actState !== 'All' && (
                <span className="text-[8px] bg-black/10 px-1 rounded font-mono font-normal">
                  {edge.actState.replace(' State', '')}
                </span>
              )}
            </div>
          </div>
        </foreignObject>
      </g>
    );
  },
  (prev, next) =>
    prev.edge.id === next.edge.id &&
    prev.isSelected === next.isSelected &&
    prev.curveOffset === next.curveOffset &&
    prev.sourceRect.x === next.sourceRect.x &&
    prev.sourceRect.y === next.sourceRect.y &&
    prev.sourceRect.width === next.sourceRect.width &&
    prev.sourceRect.height === next.sourceRect.height &&
    prev.targetRect.x === next.targetRect.x &&
    prev.targetRect.y === next.targetRect.y &&
    prev.targetRect.width === next.targetRect.width &&
    prev.targetRect.height === next.targetRect.height &&
    prev.edge.label === next.edge.label &&
    prev.edge.category === next.edge.category
);
