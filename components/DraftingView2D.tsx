
import React, { useState, useRef } from 'react';
import { BoxDimensions } from '../types';
import { calculatePanelDimensions } from '../utils/formulas';
import { COLORS, GLUE_TAB_WIDTH } from '../constants';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';

interface DraftingView2DProps {
  dimensions: BoxDimensions;
  isPrinting?: boolean;
}

export const DraftingView2D: React.FC<DraftingView2DProps> = ({ dimensions, isPrinting = false }) => {
  const panels = calculatePanelDimensions(dimensions);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const padding = 8;
  const viewBoxWidth = panels.totalWidth + padding * 2;
  const viewBoxHeight = panels.totalHeight + padding * 2;
  
  const x0 = padding;
  const xGlue = x0 + GLUE_TAB_WIDTH;
  const x1 = xGlue + panels.L_Panel;
  const x2 = x1 + panels.W_Panel;
  const x3 = x2 + panels.L_Panel;
  const x4 = x3 + panels.W_Panel;
  
  const y0 = padding;
  const yFlapTop = y0 + panels.Flap_H;
  const yBodyBottom = yFlapTop + panels.H_Panel;
  const yTotalBottom = yBodyBottom + panels.Flap_H;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isPrinting) return;
    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = (e.clientX - lastPos.current.x) / zoom;
    const dy = (e.clientY - lastPos.current.y) / zoom;
    setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => { isDragging.current = false; };
  const resetView = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };

  const Line = ({ x1, y1, x2, y2, type = 'cut' }: { x1: number, y1: number, x2: number, y2: number, type?: 'cut' | 'fold' }) => (
    <line 
      x1={x1} y1={y1} x2={x2} y2={y2} 
      stroke="#000000"
      strokeWidth={0.1}
      strokeDasharray={type === 'cut' ? '0.2,0.15' : 'none'}
    />
  );

  const Dimension = ({ x1, y1, x2, y2, label, vertical = false, offsetScale = 1 }: { x1: number, y1: number, x2: number, y2: number, label: string, vertical?: boolean, offsetScale?: number }) => {
    const offsetDist = 1.8 * offsetScale;
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    
    return (
      <g className="select-none font-black">
        <line x1={x1} y1={y1} x2={vertical ? x1 + offsetDist : x1} y2={vertical ? y1 : y1 - offsetDist} stroke="#cbd5e1" strokeWidth={0.03} />
        <line x1={x2} y1={y2} x2={vertical ? x2 + offsetDist : x2} y2={vertical ? y2 : y2 - offsetDist} stroke="#cbd5e1" strokeWidth={0.03} />
        <line 
          x1={vertical ? x1 + offsetDist : x1} 
          y1={vertical ? y1 : y1 - offsetDist} 
          x2={vertical ? x2 + offsetDist : x2} 
          y2={vertical ? y2 : y2 - offsetDist} 
          stroke={COLORS.DIMENSION} 
          strokeWidth={0.08} 
        />
        <text 
          x={vertical ? midX + offsetDist + 0.5 : midX} 
          y={vertical ? midY : midY - offsetDist - 0.6} 
          fill={COLORS.DIMENSION} 
          fontSize="0.9" 
          textAnchor="middle" 
          className="font-mono"
          transform={vertical ? `rotate(90, ${midX + offsetDist + 0.5}, ${midY})` : ""}
        >
          {label}"
        </text>
      </g>
    );
  };

  // Professional Slot Logic
  const slotW = panels.Slot_Width / 2;
  const panelNodes = [xGlue, x1, x2, x3, x4];

  return (
    <div id="drafting-view-root" className={`w-full h-full relative ${isPrinting ? 'bg-white' : 'bg-slate-100'} overflow-hidden flex flex-col`}>
      <div 
        id="drafting-canvas-container"
        className="flex-1 overflow-hidden"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <svg 
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          className="w-full h-full"
          style={{ 
            transform: isPrinting ? 'none' : `scale(${zoom}) translate(${offset.x}px, ${offset.y}px)`,
            transformOrigin: 'center center',
            vectorEffect: 'non-scaling-stroke'
          }}
        >
          {!isPrinting && (
            <defs>
              <pattern id="grid-pro" width="4" height="4" patternUnits="userSpaceOnUse">
                <path d="M 4 0 L 0 0 0 4" fill="none" stroke="#e2e8f0" strokeWidth="0.08" />
              </pattern>
            </defs>
          )}
          {!isPrinting && <rect width="100%" height="100%" fill="url(#grid-pro)" />}

          <g id="drafting-geometry">
            {/* TAPERED GLUE TAB */}
            <path 
              d={`M ${x0 + 0.3},${yFlapTop} L ${xGlue},${yFlapTop} L ${xGlue},${yBodyBottom} L ${x0 + 0.3},${yBodyBottom} L ${x0},${yBodyBottom - 0.5} L ${x0},${yFlapTop + 0.5} Z`} 
              fill="none" stroke="#000" strokeWidth="0.1" strokeDasharray="0.2,0.15" 
            />

            {/* MAIN PANELS AND SLOTS */}
            {panelNodes.map((x, i) => {
              if (i === 0) return null; // Skip glue fold for vertical cuts
              return (
                <React.Fragment key={`slots-${i}`}>
                  {/* Slots (Gaps) with slight taper for assembly */}
                  <path 
                    d={`M ${x - slotW},${y0} L ${x + slotW},${y0} L ${x + slotW * 0.5},${yFlapTop} L ${x - slotW * 0.5},${yFlapTop} Z`} 
                    fill="none" stroke="#000" strokeWidth="0.1" strokeDasharray="0.2,0.15" 
                  />
                  <path 
                    d={`M ${x - slotW * 0.5},${yBodyBottom} L ${x + slotW * 0.5},${yBodyBottom} L ${x + slotW},${yTotalBottom} L ${x - slotW},${yTotalBottom} Z`} 
                    fill="none" stroke="#000" strokeWidth="0.1" strokeDasharray="0.2,0.15" 
                  />
                </React.Fragment>
              );
            })}

            {/* PERIMETER CUTS */}
            <Line x1={xGlue} y1={y0} x2={x4} y2={y0} type="cut" />
            <Line x1={xGlue} y1={yTotalBottom} x2={x4} y2={yTotalBottom} type="cut" />
            <Line x1={x4} y1={yFlapTop} x2={x4} y2={yBodyBottom} type="cut" />

            {/* FOLDS */}
            <Line x1={xGlue} y1={yFlapTop} x2={xGlue} y2={yBodyBottom} type="fold" />
            <Line x1={x1} y1={yFlapTop} x2={x1} y2={yBodyBottom} type="fold" />
            <Line x1={x2} y1={yFlapTop} x2={x2} y2={yBodyBottom} type="fold" />
            <Line x1={x3} y1={yFlapTop} x2={x3} y2={yBodyBottom} type="fold" />
            <Line x1={xGlue} y1={yFlapTop} x2={x4} y2={yFlapTop} type="fold" />
            <Line x1={xGlue} y1={yBodyBottom} x2={x4} y2={yBodyBottom} type="fold" />

            {/* LABELS - INCREASED 50% */}
            <g className="font-mono font-black select-none">
              <text x={x0 + GLUE_TAB_WIDTH/2} y={yFlapTop + panels.H_Panel/2} fill="#000" fontSize="0.9" textAnchor="middle" className="opacity-30" transform={`rotate(-90, ${x0 + GLUE_TAB_WIDTH/2}, ${yFlapTop + panels.H_Panel/2})`}>GLUE TAB</text>
              <text x={xGlue + panels.L_Panel/2} y={yFlapTop + panels.H_Panel/2} textAnchor="middle" fill="#000" fontSize="1.5">A</text>
              <text x={x1 + panels.W_Panel/2} y={yFlapTop + panels.H_Panel/2} textAnchor="middle" fill="#000" fontSize="1.5">B</text>
              <text x={x2 + panels.L_Panel/2} y={yFlapTop + panels.H_Panel/2} textAnchor="middle" fill="#000" fontSize="1.5">C</text>
              <text x={x3 + panels.W_Panel/2} y={yFlapTop + panels.H_Panel/2} textAnchor="middle" fill="#000" fontSize="1.5">D</text>
            </g>

            {/* DIMENSIONS - INCREASED 50% AND BLACKER */}
            <Dimension x1={xGlue} y1={yFlapTop} x2={x1} y2={yFlapTop} label={panels.L_Panel.toFixed(2)} />
            <Dimension x1={x1} y1={yFlapTop} x2={x2} y2={yFlapTop} label={panels.W_Panel.toFixed(2)} />
            <Dimension x1={xGlue} y1={yFlapTop} x2={xGlue} y2={yBodyBottom} label={panels.H_Panel.toFixed(2)} vertical />
            <Dimension x1={xGlue} y1={y0} x2={xGlue} y2={yFlapTop} label={panels.Flap_H.toFixed(2)} vertical offsetScale={2} />
          </g>
        </svg>
      </div>

      <div className="absolute top-4 right-4 flex flex-col gap-2 no-export no-print">
        <button onClick={() => setZoom(z => z * 1.2)} className="bg-white p-3 rounded-xl shadow-lg hover:bg-slate-50 border border-slate-200"><ZoomIn size={22}/></button>
        <button onClick={() => setZoom(z => z / 1.2)} className="bg-white p-3 rounded-xl shadow-lg hover:bg-slate-50 border border-slate-200"><ZoomOut size={22}/></button>
        <button onClick={resetView} className="bg-white p-3 rounded-xl shadow-lg hover:bg-slate-50 border border-slate-200"><Maximize size={22}/></button>
      </div>
    </div>
  );
};
