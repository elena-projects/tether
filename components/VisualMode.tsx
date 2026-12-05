import React, { useMemo, useRef, useState } from 'react';
import { Anchor, Archive, Circle, Copy, Diamond, Eraser, Expand, Eye, History, Minimize2, Move, Paintbrush, Plus, RotateCcw, Save, Shapes, Sparkles, Square, Trash2, Triangle, Undo2, Wind } from 'lucide-react';
import { createVisualElement, deleteVisualEntry, readVisualEntries, saveVisualEntry, VisualElement, VisualEntry, VisualShape, VisualStroke, VisualTexture } from '../services/visualEntries';

type Props = { zh: boolean; onBreathe: () => void; onGround: () => void };
type Screen = 'intro' | 'create' | 'history' | 'view' | 'stored';
type VisualTool = 'draw' | 'shape';

const DRAW_COLORS = [18, 350, 42, 88, 172, 214, 268, 316];

const SHAPES: Array<{ id: VisualShape; icon: React.ReactNode; zh: string; en: string }> = [
  { id: 'circle', icon: <Circle size={17} />, zh: '圆形', en: 'Circle' },
  { id: 'square', icon: <Square size={17} />, zh: '方形', en: 'Square' },
  { id: 'diamond', icon: <Diamond size={17} />, zh: '菱形', en: 'Diamond' },
  { id: 'triangle', icon: <Triangle size={17} />, zh: '三角', en: 'Triangle' },
  { id: 'organic', icon: <Sparkles size={17} />, zh: '自由形', en: 'Organic' },
];

const TEXTURES: Array<{ id: VisualTexture; zh: string; en: string }> = [
  { id: 'smooth', zh: '平滑', en: 'Smooth' },
  { id: 'grain', zh: '颗粒', en: 'Grain' },
  { id: 'rough', zh: '粗糙', en: 'Rough' },
  { id: 'blur', zh: '模糊', en: 'Blur' },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const strokePath = (stroke: VisualStroke) => stroke.points.map((point, index) => `${index ? 'L' : 'M'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');

const visualStyle = (element: VisualElement): React.CSSProperties => {
  const color = `hsl(${element.hue} ${element.saturation}% ${element.lightness}%)`;
  const texture = element.texture === 'grain'
    ? `radial-gradient(circle at 25% 20%, rgb(255 255 255 / .28) 0 1px, transparent 1.8px), radial-gradient(circle at 70% 65%, rgb(0 0 0 / .18) 0 1px, transparent 1.7px), ${color}`
    : element.texture === 'rough'
      ? `repeating-linear-gradient(128deg, transparent 0 5px, rgb(255 255 255 / .16) 6px 7px, transparent 8px 12px), ${color}`
      : color;
  return {
    left: `${element.x}%`, top: `${element.y}%`, width: element.size, height: element.size,
    opacity: element.opacity, background: texture,
    borderRadius: element.shape === 'circle' ? '50%' : element.shape === 'organic' ? '58% 42% 64% 36% / 46% 62% 38% 54%' : element.shape === 'square' ? '10%' : '4%',
    clipPath: element.shape === 'triangle' ? 'polygon(50% 4%, 96% 92%, 4% 92%)' : undefined,
    transform: `translate(-50%, -50%) rotate(${element.shape === 'diamond' ? element.rotation + 45 : element.rotation}deg)`,
    filter: element.texture === 'blur' ? 'blur(4px)' : undefined,
  };
};

const VisualCanvas: React.FC<{
  elements: VisualElement[];
  strokes: VisualStroke[];
  selectedId?: string;
  interactive?: boolean;
  drawing?: boolean;
  immersive?: boolean;
  brush?: Pick<VisualStroke, 'hue' | 'saturation' | 'lightness' | 'width' | 'opacity'>;
  onSelect?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onStroke?: (stroke: VisualStroke) => void;
  label: string;
  moveHint?: string;
}> = ({ elements, strokes, selectedId, interactive = false, drawing = false, immersive = false, brush, onSelect, onMove, onStroke, label, moveHint = 'Drag a shape' }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number } | null>(null);
  const drawPointerRef = useRef<number | null>(null);
  const [draft, setDraft] = useState<VisualStroke | null>(null);

  const positionFromPointer = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: clamp(((clientX - rect.left) / rect.width) * 100, drawing ? 0 : 5, drawing ? 100 : 95),
      y: clamp(((clientY - rect.top) / rect.height) * 100, drawing ? 0 : 5, drawing ? 100 : 95),
    };
  };

  const finishStroke = (pointerId: number) => {
    if (!draft || drawPointerRef.current !== pointerId) return;
    const finished = draft.points.length === 1
      ? { ...draft, points: [draft.points[0], { x: clamp(draft.points[0].x + .15, 0, 100), y: draft.points[0].y }] }
      : draft;
    onStroke?.(finished);
    setDraft(null);
    drawPointerRef.current = null;
  };

  return (
    <div ref={canvasRef} className={`visual-canvas ${interactive ? 'is-interactive' : ''} ${drawing ? 'is-drawing' : ''} ${immersive ? 'is-immersive' : ''}`} role="group" aria-label={label}
      onPointerDown={event => {
        if (!interactive || !drawing || !brush || strokes.length >= 36) return;
        const point = positionFromPointer(event.clientX, event.clientY);
        if (!point) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drawPointerRef.current = event.pointerId;
        setDraft({ id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ...brush, points: [point] });
      }}
      onPointerMove={event => {
        if (!interactive) return;
        const point = positionFromPointer(event.clientX, event.clientY);
        if (!point) return;
        if (drawing && draft && drawPointerRef.current === event.pointerId) {
          const previous = draft.points[draft.points.length - 1];
          if (draft.points.length < 160 && Math.hypot(point.x - previous.x, point.y - previous.y) >= .35) {
            setDraft(current => current ? { ...current, points: [...current.points, point] } : current);
          }
          return;
        }
        if (dragRef.current?.pointerId === event.pointerId) onMove?.(dragRef.current.id, point.x, point.y);
      }}
      onPointerUp={event => {
        if (drawing) finishStroke(event.pointerId);
        if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
      }}
      onPointerCancel={event => { if (drawing) finishStroke(event.pointerId); dragRef.current = null; }}>
      <div className="visual-canvas-grid" aria-hidden="true" />
      <svg className="visual-strokes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {[...strokes, ...(draft ? [draft] : [])].map(stroke => <path key={stroke.id} d={strokePath(stroke)} fill="none"
          stroke={`hsl(${stroke.hue} ${stroke.saturation}% ${stroke.lightness}%)`} strokeWidth={stroke.width}
          strokeOpacity={stroke.opacity} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
      </svg>
      {elements.map(element => (
        <div key={element.id} className={`visual-shape ${selectedId === element.id ? 'is-selected' : ''}`}
          style={visualStyle(element)} role={interactive ? 'button' : undefined} aria-label={interactive ? `Shape ${elements.indexOf(element) + 1}` : undefined}
          tabIndex={interactive ? 0 : undefined}
          onPointerDown={event => {
            if (!interactive || drawing) return;
            event.stopPropagation();
            event.currentTarget.setPointerCapture(event.pointerId);
            dragRef.current = { id: element.id, pointerId: event.pointerId };
            onSelect?.(element.id);
          }}
          onClick={() => interactive && onSelect?.(element.id)}
          onKeyDown={event => {
            if (!interactive || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            const delta = event.shiftKey ? 5 : 1;
            onMove?.(element.id,
              clamp(element.x + (event.key === 'ArrowRight' ? delta : event.key === 'ArrowLeft' ? -delta : 0), 5, 95),
              clamp(element.y + (event.key === 'ArrowDown' ? delta : event.key === 'ArrowUp' ? -delta : 0), 5, 95));
          }} />
      ))}
      {interactive && <span className="visual-move-hint">{drawing ? <Paintbrush size={13} /> : <Move size={13} />}{drawing ? (strokes.length >= 36 ? 'Canvas full' : moveHint) : moveHint}</span>}
    </div>
  );
};

const VisualMode: React.FC<Props> = ({ zh, onBreathe, onGround }) => {
  const [screen, setScreen] = useState<Screen>('intro');
  const [entries, setEntries] = useState<VisualEntry[]>(readVisualEntries);
  const [elements, setElements] = useState<VisualElement[]>([]);
  const [strokes, setStrokes] = useState<VisualStroke[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [tool, setTool] = useState<VisualTool>('draw');
  const [immersive, setImmersive] = useState(false);
  const [brush, setBrush] = useState({ hue: 18, saturation: 62, lightness: 48, width: 3.2, opacity: .82 });
  const [memo, setMemo] = useState('');
  const [saveError, setSaveError] = useState('');
  const [parentId, setParentId] = useState<string | undefined>();
  const [viewing, setViewing] = useState<VisualEntry | null>(null);
  const selected = useMemo(() => elements.find(element => element.id === selectedId), [elements, selectedId]);
  const track = (event: string) => { try { (window as any).gtag?.('event', event); } catch { /* Analytics stays optional. */ } };

  const updateSelected = (patch: Partial<VisualElement>) => {
    if (!selected) return;
    setElements(previous => previous.map(element => element.id === selected.id ? { ...element, ...patch } : element));
  };
  const startFresh = () => {
    setElements([]); setStrokes([]); setSelectedId(''); setTool('draw'); setMemo(''); setSaveError(''); setParentId(undefined); setScreen('create'); track('tether_visual_started');
  };
  const addElement = () => {
    if (elements.length >= 8) return;
    const next = createVisualElement(elements.length);
    setElements(previous => [...previous, next]); setSelectedId(next.id);
  };
  const duplicate = () => {
    if (!selected || elements.length >= 8) return;
    const next = { ...selected, id: `shape-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, x: clamp(selected.x + 8, 5, 95), y: clamp(selected.y + 8, 5, 95) };
    setElements(previous => [...previous, next]); setSelectedId(next.id);
  };
  const remove = () => {
    if (!selected) return;
    const remaining = elements.filter(element => element.id !== selected.id);
    setElements(remaining); setSelectedId(remaining[0]?.id || '');
  };
  const useShapeTool = () => {
    setTool('shape');
    if (elements.length === 0) addElement();
  };
  const undoStroke = () => setStrokes(previous => previous.slice(0, -1));
  const save = () => {
    if (elements.length === 0 && strokes.length === 0) {
      setSaveError(zh ? '先在画布上留下一点颜色或形状，再把它收起来。' : 'Leave a little color or a shape on the canvas before saving it.');
      return;
    }
    try {
      const entry = saveVisualEntry(elements, strokes, memo, parentId);
      setSaveError(''); setEntries(readVisualEntries()); setViewing(entry); setScreen('stored'); track('tether_visual_saved');
    } catch {
      setSaveError(zh ? '这台设备暂时无法保存。你的画面还在这里，可以稍后再试。' : 'This device cannot save right now. Your visual is still here, so you can try again later.');
    }
  };
  const continueFrom = (entry: VisualEntry) => {
    const copies = entry.elements.map((element, index) => ({ ...element, id: `shape-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}` }));
    const strokeCopies = entry.strokes.map((stroke, index) => ({ ...stroke, id: `stroke-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`, points: stroke.points.map(point => ({ ...point })) }));
    setElements(copies); setStrokes(strokeCopies); setSelectedId(copies[0]?.id || ''); setTool(strokeCopies.length ? 'draw' : 'shape'); setMemo(entry.memo); setSaveError(''); setParentId(entry.id); setScreen('create');
  };
  const deleteEntry = (entry: VisualEntry) => {
    deleteVisualEntry(entry.id);
    const next = readVisualEntries(); setEntries(next); setViewing(null); setScreen('history');
  };

  if (screen === 'intro') return (
    <div className="visual-intro">
      <span className="visual-intro-mark"><Sparkles size={24} /></span>
      <h3>{zh ? '把说不清的感受，慢慢画下来' : 'Draw what feels hard to name'}</h3>
      <p>{zh ? '如果此刻的感受有颜色、线条、形状或质感，它也许会是什么样子？' : 'If this feeling had a color, line, shape, or texture, what might it look like?'}</p>
      <p className="visual-private">{zh ? '本地私密 · 只保存在这个浏览器 · 不会上传、分析或公开' : 'Private to this browser · never uploaded, analyzed, or shared'}</p>
      <div className="visual-intro-actions">
        <button className="visual-primary" onClick={startFresh}><Sparkles size={16} />{zh ? '开始视觉化' : 'Start visualizing'}</button>
        <button onClick={() => setScreen('history')}><History size={16} />{zh ? `回看记录${entries.length ? ` (${entries.length})` : ''}` : `Past visuals${entries.length ? ` (${entries.length})` : ''}`}</button>
      </div>
    </div>
  );

  if (screen === 'create' && immersive) return (
    <div className="visual-immersive" role="dialog" aria-modal="true" aria-label={zh ? '沉浸式自由画布' : 'Immersive free drawing canvas'}>
      <header><div><Paintbrush size={18} /><span>{zh ? '随意画，不需要画得像什么' : 'Draw freely—it does not need to resemble anything'}</span></div><button onClick={() => setImmersive(false)}><Minimize2 size={17} />{zh ? '完成' : 'Done'}</button></header>
      <div className="visual-immersive-paper">
        <VisualCanvas elements={elements} strokes={strokes} interactive drawing immersive brush={brush} onStroke={stroke => setStrokes(previous => [...previous, stroke])}
          label={zh ? '沉浸式自由绘画画布' : 'Immersive free drawing canvas'} moveHint={zh ? '用手指或鼠标画画' : 'Draw with your finger or mouse'} />
      </div>
      <footer>
        <div className="visual-color-row" aria-label={zh ? '画笔颜色' : 'Brush color'}>{DRAW_COLORS.map(hue => <button key={hue} aria-label={`${zh ? '颜色' : 'Color'} ${hue}`} aria-pressed={brush.hue === hue} style={{ background: `hsl(${hue} 62% 48%)` }} onClick={() => setBrush(previous => ({ ...previous, hue }))} />)}</div>
        <label><span>{zh ? '笔触' : 'Brush'}</span><input type="range" min="1" max="10" step=".5" value={brush.width} onChange={event => setBrush(previous => ({ ...previous, width: Number(event.target.value) }))} /></label>
        <button onClick={undoStroke} disabled={!strokes.length}><Undo2 size={17} /><span>{zh ? '撤销' : 'Undo'}</span></button>
        <button onClick={() => setStrokes([])} disabled={!strokes.length}><Eraser size={17} /><span>{zh ? '清空笔画' : 'Clear'}</span></button>
      </footer>
    </div>
  );

  if (screen === 'create') return (
    <div className="visual-editor">
      <div className="visual-editor-heading">
        <div><h3>{zh ? '视觉化此刻' : 'Visualize this moment'}</h3><p>{zh ? '可以自由画，也可以用形状拼贴。没有正确画法。' : 'Draw freely or arrange shapes. There is no correct way.'}</p></div>
        <button onClick={() => setScreen('history')}><History size={16} />{zh ? '历史' : 'History'}</button>
      </div>
      <div className="visual-tool-row">
        <div><button aria-pressed={tool === 'draw'} onClick={() => setTool('draw')}><Paintbrush size={16} />{zh ? '自由画笔' : 'Free draw'}</button><button aria-pressed={tool === 'shape'} onClick={useShapeTool}><Shapes size={16} />{zh ? '形状拼贴' : 'Shapes'}</button></div>
        <button className="visual-expand" onClick={() => { setTool('draw'); setImmersive(true); track('tether_visual_immersive_opened'); }}><Expand size={16} />{zh ? '放大画纸' : 'Expand canvas'}</button>
      </div>
      <div className="visual-workspace">
        <VisualCanvas elements={elements} strokes={strokes} selectedId={selectedId} interactive drawing={tool === 'draw'} brush={brush} onStroke={stroke => setStrokes(previous => [...previous, stroke])} onSelect={setSelectedId}
          onMove={(id, x, y) => setElements(previous => previous.map(element => element.id === id ? { ...element, x, y } : element))}
          label={tool === 'draw' ? (zh ? '自由绘画画布' : 'Free drawing canvas') : (zh ? '形状拼贴画布' : 'Shape collage canvas')}
          moveHint={tool === 'draw' ? (zh ? '用手指或鼠标画画' : 'Draw with your finger or mouse') : (zh ? '拖动形状' : 'Drag a shape')} />
        <aside className="visual-controls" aria-label={tool === 'draw' ? (zh ? '画笔设置' : 'Brush settings') : (zh ? '所选形状设置' : 'Selected shape settings')}>
          {tool === 'draw' ? <>
            <div className="visual-draw-heading"><span><Paintbrush size={15} />{zh ? '画笔' : 'Brush'}</span><div><button onClick={undoStroke} disabled={!strokes.length} title={zh ? '撤销上一笔' : 'Undo last stroke'}><Undo2 size={15} /></button><button onClick={() => setStrokes([])} disabled={!strokes.length} title={zh ? '清空所有笔画' : 'Clear all strokes'}><Eraser size={15} /></button></div></div>
            <fieldset><legend>{zh ? '颜色' : 'Color'}</legend><div className="visual-color-row">{DRAW_COLORS.map(hue => <button key={hue} aria-label={`${zh ? '颜色' : 'Color'} ${hue}`} aria-pressed={brush.hue === hue} style={{ background: `hsl(${hue} 62% 48%)` }} onClick={() => setBrush(previous => ({ ...previous, hue }))} />)}</div></fieldset>
            <label><span>{zh ? '笔触粗细' : 'Brush size'} <b>{brush.width.toFixed(1)}</b></span><input type="range" min="1" max="10" step=".5" value={brush.width} onChange={event => setBrush(previous => ({ ...previous, width: Number(event.target.value) }))} /></label>
            <label><span>{zh ? '透明度' : 'Opacity'} <b>{Math.round(brush.opacity * 100)}</b></span><input type="range" min="20" max="100" value={Math.round(brush.opacity * 100)} onChange={event => setBrush(previous => ({ ...previous, opacity: Number(event.target.value) / 100 }))} /></label>
            <p className="visual-draw-note">{zh ? `已留下 ${strokes.length} 笔 · 最多 36 笔，只保存在本机` : `${strokes.length} strokes · up to 36, stored only on this device`}</p>
          </> : selected ? <>
            <div className="visual-element-actions">
              <span>{zh ? `元素 ${elements.findIndex(item => item.id === selected.id) + 1} / ${elements.length}` : `Element ${elements.findIndex(item => item.id === selected.id) + 1} of ${elements.length}`}</span>
              <button onClick={addElement} disabled={elements.length >= 8} title={zh ? '添加元素' : 'Add element'}><Plus size={16} /></button>
              <button onClick={duplicate} disabled={elements.length >= 8} title={zh ? '复制元素' : 'Duplicate element'}><Copy size={15} /></button>
              <button onClick={remove} title={zh ? '删除元素' : 'Delete element'}><Trash2 size={15} /></button>
            </div>
            <fieldset><legend>{zh ? '形状' : 'Shape'}</legend><div className="visual-segments">{SHAPES.map(shape => <button type="button" key={shape.id} aria-pressed={selected.shape === shape.id} onClick={() => updateSelected({ shape: shape.id })} title={zh ? shape.zh : shape.en}>{shape.icon}<span>{zh ? shape.zh : shape.en}</span></button>)}</div></fieldset>
            <label><span>{zh ? '色相' : 'Hue'}<i style={{ background: `hsl(${selected.hue} 70% 55%)` }} /></span><input type="range" min="0" max="360" value={selected.hue} onChange={event => updateSelected({ hue: Number(event.target.value) })} /></label>
            <div className="visual-control-pair"><label><span>{zh ? '饱和度' : 'Saturation'} <b>{selected.saturation}</b></span><input type="range" min="0" max="100" value={selected.saturation} onChange={event => updateSelected({ saturation: Number(event.target.value) })} /></label><label><span>{zh ? '明度' : 'Lightness'} <b>{selected.lightness}</b></span><input type="range" min="15" max="90" value={selected.lightness} onChange={event => updateSelected({ lightness: Number(event.target.value) })} /></label></div>
            <div className="visual-control-pair"><label><span>{zh ? '大小' : 'Size'} <b>{selected.size}</b></span><input type="range" min="24" max="150" value={selected.size} onChange={event => updateSelected({ size: Number(event.target.value) })} /></label><label><span>{zh ? '透明度' : 'Opacity'} <b>{Math.round(selected.opacity * 100)}</b></span><input type="range" min="15" max="100" value={Math.round(selected.opacity * 100)} onChange={event => updateSelected({ opacity: Number(event.target.value) / 100 })} /></label></div>
            <fieldset><legend>{zh ? '质感' : 'Texture'}</legend><div className="visual-textures">{TEXTURES.map(texture => <button type="button" key={texture.id} aria-pressed={selected.texture === texture.id} onClick={() => updateSelected({ texture: texture.id })}>{zh ? texture.zh : texture.en}</button>)}</div></fieldset>
            <label><span>{zh ? '旋转' : 'Rotation'} <b>{selected.rotation}°</b></span><input type="range" min="-180" max="180" value={selected.rotation} onChange={event => updateSelected({ rotation: Number(event.target.value) })} /></label>
          </> : <button className="visual-add-shape" onClick={addElement}><Plus size={16} />{zh ? '添加一个形状' : 'Add a shape'}</button>}
        </aside>
      </div>
      <div className="visual-save-row">
        <label htmlFor="visual-memo"><span>{zh ? '一句备忘（可留空）' : 'A short note (optional)'}</span><input id="visual-memo" maxLength={120} value={memo} onChange={event => setMemo(event.target.value)} placeholder={zh ? '一个事件、地点，或任何你想记住的词' : 'An event, place, or any word you want to remember'} /></label>
        {saveError && <p className="visual-save-error" role="alert">{saveError}</p>}
        <button className="visual-primary" onClick={save}><Archive size={16} />{zh ? '放好，先收起来' : 'Put it away for now'}</button>
      </div>
    </div>
  );

  if (screen === 'history') return (
    <div className="visual-history">
      <div className="visual-editor-heading"><div><h3>{zh ? '视觉记录' : 'Visual history'}</h3><p>{zh ? '只保存在这个浏览器；共用设备的人可能看到，清除浏览器数据会删除记录。' : 'Saved only in this browser. People sharing it may see them, and clearing browser data removes them.'}</p></div><button onClick={startFresh}><Plus size={16} />{zh ? '新的状态' : 'New state'}</button></div>
      {entries.length === 0 ? <div className="visual-empty"><Eye size={24} /><p>{zh ? '这里还没有记录。什么时候想画，都可以。' : 'Nothing here yet. Begin whenever it feels right.'}</p><button className="visual-primary" onClick={startFresh}>{zh ? '开始视觉化' : 'Start visualizing'}</button></div>
        : <div className="visual-history-grid">{entries.map(entry => <button key={entry.id} onClick={() => { setViewing(entry); setScreen('view'); }}><VisualCanvas elements={entry.elements} strokes={entry.strokes} label={zh ? '视觉记录预览' : 'Visual entry preview'} /><span>{entry.memo || (zh ? '没有备忘' : 'No note')}</span><time>{new Date(entry.createdAt).toLocaleDateString(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time></button>)}</div>}
      <button className="visual-back-link" onClick={() => setScreen('intro')}>{zh ? '返回视觉模式' : 'Back to visual mode'}</button>
    </div>
  );

  if ((screen === 'view' || screen === 'stored') && viewing) return (
    <div className={`visual-view ${screen === 'stored' ? 'is-stored' : ''}`}>
      {screen === 'stored' && <div className="visual-stored-message" role="status"><Save size={18} /><span>{zh ? '已经替你放好了。' : 'It is put away now.'}</span></div>}
      <VisualCanvas elements={viewing.elements} strokes={viewing.strokes} label={zh ? '已保存的视觉记录' : 'Saved visual entry'} />
      <div className="visual-view-meta"><div><time>{new Date(viewing.createdAt).toLocaleString(zh ? 'zh-CN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })}</time>{viewing.memo && <p>{viewing.memo}</p>}</div><button onClick={() => continueFrom(viewing)}><RotateCcw size={15} />{zh ? '另存为新的状态' : 'Save a new state from this'}</button></div>
      {screen === 'view' && <p className="visual-reflection">{zh ? '隔了一段时间再看它，你现在注意到什么？不需要回答。' : 'Looking again after some time, what do you notice? You do not need to answer.'}</p>}
      <div className="visual-safety-exit">
        <p>{zh ? '如果现在看它觉得有点重，可以随时合上，或先回到当下。' : 'If looking at this feels heavy, you can close it or gently return to the present.'}</p>
        <div><button onClick={onBreathe}><Wind size={15} />{zh ? '跟着呼吸' : 'Breathe'}</button><button onClick={onGround}><Anchor size={15} />{zh ? '五感安抚' : 'Ground'}</button></div>
      </div>
      <div className="visual-view-actions"><button onClick={() => setScreen('history')}><History size={15} />{zh ? '全部记录' : 'All entries'}</button><button className="visual-delete" onClick={() => deleteEntry(viewing)}><Trash2 size={15} />{zh ? '删除这条记录' : 'Delete this entry'}</button></div>
    </div>
  );

  return null;
};

export default VisualMode;

