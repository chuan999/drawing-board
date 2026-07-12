'use client';

import { useRef, useState, useEffect, useCallback } from 'react';

interface Layer {
  id: number;
  canvas: HTMLCanvasElement;
  visible: boolean;
  name: string;
  bg: boolean;
}

export default function Whiteboard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<Layer[]>([]);
  const activeLayerRef = useRef(0);
  const layerIdCounterRef = useRef(0);

  const [tool, setToolState] = useState<'brush' | 'eraser' | 'select'>('brush');
  const [brushType, setBrushType] = useState<'round' | 'square' | 'spray'>('round');
  const [strokeColor, setStrokeColor] = useState('#1a1a1a');
  const [brushSize, setBrushSize] = useState(4);
  const [eraserSize, setEraserSize] = useState(10);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [showBrushPopup, setShowBrushPopup] = useState(false);
  const [showEraserPopup, setShowEraserPopup] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [sizeIndicator, setSizeIndicator] = useState<string | null>(null);

  const dprRef = useRef(1);
  const WRef = useRef(0);
  const HRef = useRef(0);
  const isDrawingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);

  // Selection state
  const selectingRef = useRef(false);
  const selStartXRef = useRef(0);
  const selStartYRef = useRef(0);
  const selectionRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const isDraggingSelRef = useRef(false);
  const dragOffsetXRef = useRef(0);
  const dragOffsetYRef = useRef(0);
  const selectionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasBaseRef = useRef<ImageData | null>(null);

  const toolRef = useRef(tool);
  useEffect(() => { toolRef.current = tool; }, [tool]);
  const brushTypeRef = useRef(brushType);
  useEffect(() => { brushTypeRef.current = brushType; }, [brushType]);
  const strokeColorRef = useRef(strokeColor);
  useEffect(() => { strokeColorRef.current = strokeColor; }, [strokeColor]);
  const layersDataRef = useRef(layers);
  useEffect(() => { layersDataRef.current = layers; }, [layers]);
  const activeLayerIdxRef = useRef(activeLayerIdx);
  useEffect(() => { activeLayerIdxRef.current = activeLayerIdx; }, [activeLayerIdx]);

  const getSize = useCallback(() => tool === 'eraser' ? eraserSize : brushSize, [tool, brushSize, eraserSize]);

  const createLayerCanvas = useCallback((w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }, []);

  const getActiveLayerCtx = useCallback(() => {
    const ls = layersDataRef.current;
    if (!ls[activeLayerIdxRef.current]) return null;
    return ls[activeLayerIdxRef.current].canvas.getContext('2d');
  }, []);

  const compositeLayers = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ls = layersDataRef.current;
    const hasBg = ls.some(l => l.bg && l.visible);
    if (hasBg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, WRef.current, HRef.current); }
    else { ctx.clearRect(0, 0, WRef.current, HRef.current); }
    for (const layer of ls) {
      if (!layer.visible) continue;
      ctx.drawImage(layer.canvas, 0, 0);
    }
  }, []);

  const renderLayerList = useCallback(() => {
    setLayers([...layersDataRef.current]);
    setActiveLayerIdx(activeLayerIdxRef.current);
  }, []);

  const addLayer = useCallback((name?: string) => {
    const ls = layersDataRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const lc = createLayerCanvas(canvas.width, canvas.height);
    const idx = ls.length;
    const newLayers = [...ls, { id: layerIdCounterRef.current++, canvas: lc, visible: true, name: name || `图层 ${idx}`, bg: false }];
    layersDataRef.current = newLayers;
    activeLayerIdxRef.current = idx;
    compositeLayers();
    renderLayerList();
  }, [createLayerCanvas, compositeLayers, renderLayerList]);

  const removeLayer = useCallback((i: number) => {
    const ls = layersDataRef.current;
    if (ls.length <= 1 || ls[i].bg) return;
    const newLayers = ls.filter((_, idx) => idx !== i);
    layersDataRef.current = newLayers;
    if (activeLayerIdxRef.current >= newLayers.length) activeLayerIdxRef.current = newLayers.length - 1;
    compositeLayers();
    renderLayerList();
  }, [compositeLayers, renderLayerList]);

  const setActiveLayer = useCallback((i: number) => {
    if (i < 0 || i >= layersDataRef.current.length) return;
    activeLayerIdxRef.current = i;
    renderLayerList();
  }, [renderLayerList]);

  const toggleLayerVisibility = useCallback((i: number) => {
    const ls = layersDataRef.current;
    ls[i].visible = !ls[i].visible;
    layersDataRef.current = ls;
    compositeLayers();
    renderLayerList();
  }, [compositeLayers, renderLayerList]);

  // Init layers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    dprRef.current = dpr;
    const w = Math.min(window.innerWidth - 40, 1100);
    const h = Math.min(window.innerHeight - 40, 720);
    const pw = w * dpr;
    const ph = h * dpr;
    canvas.width = pw;
    canvas.height = ph;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    WRef.current = w;
    HRef.current = h;

    const bgCanvas = createLayerCanvas(pw, ph);
    const bgCtx = bgCanvas.getContext('2d')!;
    bgCtx.fillStyle = '#ffffff';
    bgCtx.fillRect(0, 0, pw, ph);
    const bg: Layer = { id: layerIdCounterRef.current++, canvas: bgCanvas, visible: true, name: '背景', bg: true };
    const l1 = createLayerCanvas(pw, ph);
    const layer1: Layer = { id: layerIdCounterRef.current++, canvas: l1, visible: true, name: '图层 1', bg: false };
    layersDataRef.current = [bg, layer1];
    activeLayerIdxRef.current = 1;
    setLayers([...layersDataRef.current]);
    setActiveLayerIdx(1);

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    compositeLayers();
  }, [createLayerCanvas, compositeLayers]);

  // Resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      cancelSelection();
      const dpr = window.devicePixelRatio || 1;
      dprRef.current = dpr;
      const w = Math.min(window.innerWidth - 40, 1100);
      const h = Math.min(window.innerHeight - 40, 720);
      const pw = w * dpr;
      const ph = h * dpr;
      for (const layer of layersDataRef.current) {
        layer.canvas.width = pw;
        layer.canvas.height = ph;
      }
      canvas.width = pw;
      canvas.height = ph;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      WRef.current = w;
      HRef.current = h;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      compositeLayers();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [compositeLayers]);

  // Save
  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'drawing.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, []);

  // Selection
  const showSelection = useCallback((s: { x: number; y: number; w: number; h: number }) => {
    const overlay = document.getElementById('selectionOverlay');
    if (!overlay) return;
    overlay.style.display = 'block';
    overlay.style.left = s.x + 'px';
    overlay.style.top = s.y + 'px';
    overlay.style.width = s.w + 'px';
    overlay.style.height = s.h + 'px';
  }, []);

  const hideSelectionOverlay = useCallback(() => {
    const overlay = document.getElementById('selectionOverlay');
    if (overlay) overlay.style.display = 'none';
  }, []);

  const cancelSelection = useCallback(() => {
    const sel = selectionRef.current;
    const base = canvasBaseRef.current;
    const selCanvas = selectionCanvasRef.current;
    const canvas = canvasRef.current;
    if (sel && base && selCanvas) {
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.putImageData(base, 0, 0);
        const selCtx = selCanvas.getContext('2d');
        if (selCtx) {
          const imgData = selCtx.getImageData(0, 0, selCanvas.width, selCanvas.height);
          ctx.putImageData(imgData, sel.x * dprRef.current, sel.y * dprRef.current);
        }
      }
    }
    hideSelectionOverlay();
    selectionRef.current = null;
    selectionCanvasRef.current = null;
    canvasBaseRef.current = null;
    selectingRef.current = false;
    isDraggingSelRef.current = false;
  }, [hideSelectionOverlay]);

  const captureSelection = useCallback((s: { x: number; y: number; w: number; h: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = dprRef.current;
    const selCanvas = document.createElement('canvas');
    selCanvas.width = s.w * dpr;
    selCanvas.height = s.h * dpr;
    const selCtx = selCanvas.getContext('2d')!;
    const imageData = ctx.getImageData(s.x * dpr, s.y * dpr, s.w * dpr, s.h * dpr);
    selCtx.putImageData(imageData, 0, 0);
    ctx.clearRect(s.x, s.y, s.w, s.h);
    canvasBaseRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    selectionCanvasRef.current = selCanvas;
  }, []);

  // Drawing
  const getPos = useCallback((e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const te = e as TouchEvent;
    const src = te.changedTouches?.[0] || (e as React.TouchEvent).touches?.[0] || (e as MouseEvent);
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  }, []);

  const startDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    const t = toolRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (t === 'select') {
      const sel = selectionRef.current;
      if (sel && pos.x >= sel.x && pos.x <= sel.x + sel.w &&
          pos.y >= sel.y && pos.y <= sel.y + sel.h) {
        isDraggingSelRef.current = true;
        dragOffsetXRef.current = pos.x - sel.x;
        dragOffsetYRef.current = pos.y - sel.y;
        return;
      }
      selectingRef.current = true;
      selStartXRef.current = pos.x;
      selStartYRef.current = pos.y;
      showSelection({ x: pos.x, y: pos.y, w: 0, h: 0 });
      return;
    }

    isDrawingRef.current = true;
    lastXRef.current = pos.x;
    lastYRef.current = pos.y;
    const lctx = getActiveLayerCtx();
    if (lctx) {
      lctx.beginPath();
      lctx.moveTo(pos.x, pos.y);
    }
  }, [getPos, getActiveLayerCtx, showSelection]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const t = toolRef.current;

    if (t === 'select') {
      if (isDraggingSelRef.current) {
        const nx = pos.x - dragOffsetXRef.current;
        const ny = pos.y - dragOffsetYRef.current;
        const base = canvasBaseRef.current;
        const sel = selectionRef.current;
        if (base && sel) {
          ctx.putImageData(base, 0, 0);
          const selCanvas = selectionCanvasRef.current;
          if (selCanvas) {
            const selCtx = selCanvas.getContext('2d')!;
            const imgData = selCtx.getImageData(0, 0, selCanvas.width, selCanvas.height);
            ctx.putImageData(imgData, nx * dprRef.current, ny * dprRef.current);
          }
          showSelection({ x: nx, y: ny, w: sel.w, h: sel.h });
        }
        return;
      }
      if (!selectingRef.current) return;
      const x = Math.min(selStartXRef.current, pos.x);
      const y = Math.min(selStartYRef.current, pos.y);
      const w = Math.abs(pos.x - selStartXRef.current);
      const h = Math.abs(pos.y - selStartYRef.current);
      showSelection({ x, y, w, h });
      return;
    }

    if (!isDrawingRef.current) return;
    const lctx = getActiveLayerCtx();
    if (!lctx) return;
    const curSize = t === 'eraser' ? eraserSize : brushSize;
    const curColor = strokeColorRef.current;

    lctx.beginPath();
    lctx.moveTo(lastXRef.current, lastYRef.current);
    lctx.lineTo(pos.x, pos.y);

    if (t === 'eraser') {
      lctx.strokeStyle = '#ffffff';
      lctx.lineWidth = curSize;
    } else {
      lctx.strokeStyle = curColor;
      lctx.lineWidth = curSize;
    }

    const bt = brushTypeRef.current;
    if (bt === 'square') lctx.lineCap = 'square';
    else lctx.lineCap = 'round';
    lctx.lineJoin = 'round';
    lctx.stroke();

    if (bt === 'spray' && t === 'brush') {
      drawSpray(lctx, lastXRef.current, lastYRef.current, pos.x, pos.y, curSize, curColor);
    }

    lastXRef.current = pos.x;
    lastYRef.current = pos.y;
    compositeLayers();
  }, [getPos, getActiveLayerCtx, compositeLayers, showSelection, brushSize, eraserSize]);

  const endDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const t = toolRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (t === 'select') {
      if (isDraggingSelRef.current) {
        isDraggingSelRef.current = false;
        const pos = getPos(e);
        const sel = selectionRef.current;
        if (sel) {
          sel.x = pos.x - dragOffsetXRef.current;
          sel.y = pos.y - dragOffsetYRef.current;
          canvasBaseRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const lctx = getActiveLayerCtx();
          if (lctx) lctx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0);
        }
        return;
      }
      if (selectingRef.current) {
        selectingRef.current = false;
        const pos = getPos(e);
        const x = Math.min(selStartXRef.current, pos.x);
        const y = Math.min(selStartYRef.current, pos.y);
        const w = Math.abs(pos.x - selStartXRef.current);
        const h = Math.abs(pos.y - selStartYRef.current);
        if (w > 2 && h > 2) {
          const s = { x, y, w, h };
          selectionRef.current = s;
          captureSelection(s);
          showSelection(s);
        } else {
          cancelSelection();
        }
        return;
      }
    }

    if (isDrawingRef.current) {
      compositeLayers();
    }
    isDrawingRef.current = false;
  }, [getPos, getActiveLayerCtx, compositeLayers, captureSelection, showSelection, cancelSelection]);

  const drawSpray = (lctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, sz: number, color: string) => {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.floor(dist / 2));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const cx = x1 + (x2 - x1) * t;
      const cy = y1 + (y2 - y1) * t;
      for (let j = 0; j < 8; j++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * sz * 1.8;
        const sx = cx + Math.cos(angle) * r;
        const sy = cy + Math.sin(angle) * r;
        lctx.fillStyle = color;
        lctx.beginPath();
        lctx.arc(sx, sy, Math.max(0.5, sz * 0.15), 0, Math.PI * 2);
        lctx.fill();
      }
    }
  };

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectionRef.current) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        if (canvasBaseRef.current) ctx.putImageData(canvasBaseRef.current, 0, 0);
        hideSelectionOverlay();
        const lctx = getActiveLayerCtx();
        if (lctx) lctx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0);
        selectionRef.current = null;
        selectionCanvasRef.current = null;
        canvasBaseRef.current = null;
      }
      if (e.key === 'Escape') {
        cancelSelection();
        setShowBrushPopup(false);
        setShowEraserPopup(false);
        setShowLayers(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [cancelSelection, hideSelectionOverlay, getActiveLayerCtx]);

  const setTool = useCallback((t: 'brush' | 'eraser' | 'select') => {
    setToolState(t);
    cancelSelection();
    setShowBrushPopup(false);
    setShowEraserPopup(false);
  }, [cancelSelection]);

  const showSize = (val: number) => {
    setSizeIndicator(val + 'px');
    setTimeout(() => setSizeIndicator(null), 1000);
  };

  return (
    <div className="relative inline-block rounded-xl shadow-lg overflow-hidden bg-white" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="block touch-none cursor-crosshair"
        onMouseDown={startDraw}
        onMouseMove={draw}
        onMouseUp={endDraw}
        onMouseLeave={endDraw}
        onTouchStart={startDraw}
        onTouchMove={draw}
        onTouchEnd={endDraw}
      />

      {/* Top-right toolbar */}
      <div className="absolute top-4 right-4 flex gap-1.5 z-10 bg-white/90 backdrop-blur p-1.5 rounded-lg shadow-md">
        <div className="relative w-[38px] h-[38px] rounded-lg overflow-hidden cursor-pointer shrink-0">
          <input
            type="color"
            value={strokeColor}
            onChange={e => setStrokeColor(e.target.value)}
            className="absolute w-[150%] h-[150%] -top-[25%] -left-[25%] cursor-pointer border-0 p-0"
          />
          <div className="w-full h-full rounded-lg border border-gray-300 pointer-events-none" style={{ background: strokeColor }} />
        </div>

        <button
          className={`tool-btn ${tool === 'brush' ? 'active' : ''}`}
          title="画笔"
          onClick={() => { setTool('brush'); setShowBrushPopup(v => !v); setShowEraserPopup(false); }}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-[#333] stroke-2 stroke-linecap-round stroke-linejoin-round"><path d="M13 3l7 7-9 9-7-7 9-9z"/><path d="M10 6l8 8"/><circle cx="6" cy="18" r="3"/></svg>
        </button>

        <button
          className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
          title="橡皮"
          onClick={() => { setTool('eraser'); setShowEraserPopup(v => !v); setShowBrushPopup(false); }}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-[#333] stroke-2 stroke-linecap-round stroke-linejoin-round"><path d="M20 20H7l-5-5 9-9 9 9-5 5z"/><path d="M18 13l-5-5"/><path d="M11 20l5-5"/></svg>
        </button>

        <button
          className={`tool-btn ${tool === 'select' ? 'active' : ''}`}
          title="选区"
          onClick={() => setTool('select')}
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-[#333] stroke-2 stroke-linecap-round stroke-linejoin-round"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>
        </button>

        <button className="tool-btn" title="保存为图片" onClick={handleSave}>
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-[#333] stroke-2 stroke-linecap-round stroke-linejoin-round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        </button>

        {/* Brush popup */}
        {showBrushPopup && (
          <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-lg p-3 z-30 min-w-[160px]">
            <label className="block text-xs text-gray-500 mb-1">画笔大小</label>
            <input type="range" min={1} max={80} value={brushSize} onChange={e => { setBrushSize(+e.target.value); showSize(+e.target.value); }} className="w-full accent-black" />
            <div className="mt-2"><label className="block text-xs text-gray-500 mb-1">笔刷类型</label></div>
            <div className="flex gap-1.5">
              {(['round', 'square', 'spray'] as const).map(type => (
                <button
                  key={type}
                  className={`w-8 h-8 border rounded-md text-xs flex items-center justify-center cursor-pointer transition-colors ${brushType === type ? 'border-gray-700 bg-gray-200' : 'border-gray-300 bg-white hover:bg-gray-100'}`}
                  onClick={() => setBrushType(type)}
                >{type === 'round' ? '圆' : type === 'square' ? '方' : '喷'}</button>
              ))}
            </div>
          </div>
        )}

        {/* Eraser popup */}
        {showEraserPopup && (
          <div className="absolute top-full right-0 mt-2 bg-white rounded-xl shadow-lg p-3 z-30 min-w-[160px]">
            <label className="block text-xs text-gray-500 mb-1">橡皮大小</label>
            <input type="range" min={1} max={80} value={eraserSize} onChange={e => { setEraserSize(+e.target.value); showSize(+e.target.value); }} className="w-full accent-black" />
          </div>
        )}
      </div>

      {/* Layers button */}
      <button
        className="absolute top-4 left-4 z-10 tool-btn"
        title="图层"
        onClick={() => setShowLayers(v => !v)}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-[#333] stroke-2 stroke-linecap-round stroke-linejoin-round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
      </button>

      {/* Layers panel */}
      {showLayers && (
        <div className="absolute top-[60px] left-4 bg-white/95 backdrop-blur rounded-xl shadow-lg p-2.5 z-30 min-w-[180px] max-h-[300px] overflow-y-auto">
          <div className="flex justify-between items-center mb-2 text-sm font-semibold text-gray-700">
            <span>图层</span>
            <button className="w-6 h-6 border border-gray-300 rounded text-base leading-none flex items-center justify-center cursor-pointer hover:bg-gray-100" onClick={() => addLayer()} title="添加图层">+</button>
          </div>
          {layers.map((layer, i) => (
            <div
              key={layer.id}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer text-sm transition-colors ${i === activeLayerIdx ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
              onClick={() => setActiveLayer(i)}
            >
              <span
                className={`w-[18px] h-[18px] border border-gray-400 rounded cursor-pointer flex items-center justify-center text-[11px] text-gray-500 shrink-0 ${!layer.visible ? 'bg-gray-200' : ''}`}
                onClick={e => { e.stopPropagation(); toggleLayerVisibility(i); }}
              >{layer.visible ? '👁' : ''}</span>
              <span className="flex-1 truncate">{layer.name}</span>
              {!layer.bg && (
                <button
                  className="w-[18px] h-[18px] border-0 bg-none cursor-pointer text-sm text-gray-400 hover:text-red-500 hover:bg-gray-100 rounded flex items-center justify-center shrink-0"
                  onClick={e => { e.stopPropagation(); removeLayer(i); }}
                >×</button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Selection overlay */}
      <div id="selectionOverlay" className="absolute border border-dashed border-gray-400 bg-black/5 pointer-events-none hidden z-[5]" />

      {/* Size indicator */}
      {sizeIndicator && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2.5 py-1 rounded-md pointer-events-none whitespace-nowrap z-20">
          {sizeIndicator}
        </div>
      )}
    </div>
  );
}
