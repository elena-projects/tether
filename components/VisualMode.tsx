import React, { useMemo, useRef, useState } from 'react';
import { Archive, Circle, Copy, Diamond, Droplets, Eye, History, Move, Plus, RotateCcw, Save, Sparkles, Square, Trash2, Triangle, Wind, Anchor } from 'lucide-react';
import { createVisualElement, deleteVisualEntry, readVisualEntries, saveVisualEntry, VisualElement, VisualEntry, VisualShape, VisualTexture } from '../services/visualEntries';

type Props = { zh: boolean; onBreathe: () => void; onGround: () => void };
type Screen = 'intro' | 'create' | 'history' | 'view' | 'stored';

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
  selectedId?: string;
  interactive?: boolean;
  onSelect?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void;
  label: string;
  moveHint?: string;
}> = ({ elements, selectedId, interactive = false, onSelect, onMove, label, moveHint = 'Drag a shape' }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number } | null>(null);

  const positionFromPointer = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return {
      x: clamp(((clientX - rect.left) / rect.width) * 100, 5, 95),
      y: clamp(((clientY - rect.top) / rect.height) * 100, 5, 95),
    };
  };

  return (
    <div ref={canvasRef} className={`visual-canvas ${interactive ? 'is-interactive' : ''}`} role="group" aria-label={label}
      onPointerMove={event => {
        if (!interactive || !dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
        const point = positionFromPointer(event.clientX, event.clientY);
        if (point) onMove?.(dragRef.current.id, point.x, point.y);
      }}
      onPointerUp={event => { if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null; }}
      onPointerCancel={() => { dragRef.current = null; }}>
      <div className="visual-canvas-grid" aria-hidden="true" />
      {elements.map(element => (
        <div key={element.id} className={`visual-shape ${selectedId === element.id ? 'is-selected' : ''}`}
          style={visualStyle(element)} role={interactive ? 'button' : undefined} aria-label={interactive ? `Shape ${elements.indexOf(element) + 1}` : undefined}
          tabIndex={interactive ? 0 : undefined}
          onPointerDown={event => {
            if (!interactive) return;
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
      {interactive && <span className="visual-move-hint"><Move size={13} />{moveHint}</span>}
    </div>
  );
};

const VisualMode: React.FC<Props> = ({ zh, onBreathe, onGround }) => {
  const [screen, setScreen] = useState<Screen>('intro');
  const [entries, setEntries] = useState<VisualEntry[]>(readVisualEntries);
  const [elements, setElements] = useState<VisualElement[]>([createVisualElement()]);
  const [selectedId, setSelectedId] = useState(elements[0].id);
  const [memo, setMemo] = useState('');
  const [saveError, setSaveError] = useState('');
  const [parentId, setParentId] = useState<string | undefined>();
  const [viewing, setViewing] = useState<VisualEntry | null>(null);
  const selected = useMemo(() => elements.find(element => element.id === selectedId) || elements[0], [elements, selectedId]);

  const updateSelected = (patch: Partial<VisualElement>) => setElements(previous => previous.map(element => element.id === selected.id ? { ...element, ...patch } : element));
  const startFresh = () => {
    const first = createVisualElement();
    setElements([first]); setSelectedId(first.id); setMemo(''); setSaveError(''); setParentId(undefined); setScreen('create');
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
    if (elements.length === 1) return;
    const remaining = elements.filter(element => element.id !== selected.id);
    setElements(remaining); setSelectedId(remaining[0].id);
  };
  const save = () => {
    try {
      const entry = saveVisualEntry(elements, memo, parentId);
      setSaveError(''); setEntries(readVisualEntries()); setViewing(entry); setScreen('stored');
    } catch {
      setSaveError(zh ? '这台设备暂时无法保存。你的画面还在这里，可以稍后再试。' : 'This device cannot save right now. Your visual is still here, so you can try again later.');
    }
  };
  const continueFrom = (entry: VisualEntry) => {
    const copies = entry.elements.map((element, index) => ({ ...element, id: `shape-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}` }));
    setElements(copies); setSelectedId(copies[0].id); setMemo(entry.memo); setSaveError(''); setParentId(entry.id); setScreen('create');
  };
  const deleteEntry = (entry: VisualEntry) => {
    deleteVisualEntry(entry.id);
    const next = readVisualEntries(); setEntries(next); setViewing(null); setScreen('history');
  };

  if (screen === 'intro') return (
    <div className="visual-intro">
      <span className="visual-intro-mark"><Sparkles size={24} /></span>
      <h3>{zh ? '把说不清的感受，放成一个形状' : 'Give what is hard to name a shape'}</h3>
      <p>{zh ? '如果此刻的感受有颜色、形状或质感，它也许会是什么样子？' : 'If this feeling had a color, shape, or texture, what might it look like?'}</p>
      <p className="visual-private">{zh ? '本地私密 · 只保存在这个浏览器 · 不会上传、分析或公开' : 'Private to this browser · never uploaded, analyzed, or shared'}</p>
      <div className="visual-intro-actions">
        <button className="visual-primary" onClick={startFresh}><Sparkles size={16} />{zh ? '开始视觉化' : 'Start visualizing'}</button>
        <button onClick={() => setScreen('history')}><History size={16} />{zh ? `回看记录${entries.length ? ` (${entries.length})` : ''}` : `Past visuals${entries.length ? ` (${entries.length})` : ''}`}</button>
      </div>
    </div>
  );

  if (screen === 'create') return (
    <div className="visual-editor">
      <div className="visual-editor-heading">
        <div><h3>{zh ? '视觉化此刻' : 'Visualize this moment'}</h3><p>{zh ? '没有正确画法，也不需要解释。' : 'There is no correct way, and nothing to explain.'}</p></div>
        <button onClick={() => setScreen('history')}><History size={16} />{zh ? '历史' : 'History'}</button>
      </div>
      <div className="visual-workspace">
        <VisualCanvas elements={elements} selectedId={selectedId} interactive onSelect={setSelectedId}
          onMove={(id, x, y) => setElements(previous => previous.map(element => element.id === id ? { ...element, x, y } : element))}
          label={zh ? '视觉创作画布。拖动形状来排列。' : 'Visual canvas. Drag shapes to arrange them.'} moveHint={zh ? '拖动形状' : 'Drag a shape'} />
        <aside className="visual-controls" aria-label={zh ? '所选形状设置' : 'Selected shape settings'}>
          <div className="visual-element-actions">
            <span>{zh ? `元素 ${elements.findIndex(item => item.id === selected.id) + 1} / ${elements.length}` : `Element ${elements.findIndex(item => item.id === selected.id) + 1} of ${elements.length}`}</span>
            <button onClick={addElement} disabled={elements.length >= 8} title={zh ? '添加元素' : 'Add element'}><Plus size={16} /></button>
            <button onClick={duplicate} disabled={elements.length >= 8} title={zh ? '复制元素' : 'Duplicate element'}><Copy size={15} /></button>
            <button onClick={remove} disabled={elements.length === 1} title={zh ? '删除元素' : 'Delete element'}><Trash2 size={15} /></button>
          </div>
          <fieldset><legend>{zh ? '形状' : 'Shape'}</legend><div className="visual-segments">{SHAPES.map(shape => <button type="button" key={shape.id} aria-pressed={selected.shape === shape.id} onClick={() => updateSelected({ shape: shape.id })} title={zh ? shape.zh : shape.en}>{shape.icon}<span>{zh ? shape.zh : shape.en}</span></button>)}</div></fieldset>
          <label><span>{zh ? '色相' : 'Hue'}<i style={{ background: `hsl(${selected.hue} 70% 55%)` }} /></span><input type="range" min="0" max="360" value={selected.hue} onChange={event => updateSelected({ hue: Number(event.target.value) })} /></label>
          <div className="visual-control-pair">
            <label><span>{zh ? '饱和度' : 'Saturation'} <b>{selected.saturation}</b></span><input type="range" min="0" max="100" value={selected.saturation} onChange={event => updateSelected({ saturation: Number(event.target.value) })} /></label>
            <label><span>{zh ? '明度' : 'Lightness'} <b>{selected.lightness}</b></span><input type="range" min="15" max="90" value={selected.lightness} onChange={event => updateSelected({ lightness: Number(event.target.value) })} /></label>
          </div>
          <div className="visual-control-pair">
            <label><span>{zh ? '大小' : 'Size'} <b>{selected.size}</b></span><input type="range" min="24" max="150" value={selected.size} onChange={event => updateSelected({ size: Number(event.target.value) })} /></label>
            <label><span>{zh ? '透明度' : 'Opacity'} <b>{Math.round(selected.opacity * 100)}</b></span><input type="range" min="15" max="100" value={Math.round(selected.opacity * 100)} onChange={event => updateSelected({ opacity: Number(event.target.value) / 100 })} /></label>
          </div>
          <fieldset><legend>{zh ? '质感' : 'Texture'}</legend><div className="visual-textures">{TEXTURES.map(texture => <button type="button" key={texture.id} aria-pressed={selected.texture === texture.id} onClick={() => updateSelected({ texture: texture.id })}>{zh ? texture.zh : texture.en}</button>)}</div></fieldset>
          <label><span>{zh ? '旋转' : 'Rotation'} <b>{selected.rotation}°</b></span><input type="range" min="-180" max="180" value={selected.rotation} onChange={event => updateSelected({ rotation: Number(event.target.value) })} /></label>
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
        : <div className="visual-history-grid">{entries.map(entry => <button key={entry.id} onClick={() => { setViewing(entry); setScreen('view'); }}><VisualCanvas elements={entry.elements} label={zh ? '视觉记录预览' : 'Visual entry preview'} /><span>{entry.memo || (zh ? '没有备忘' : 'No note')}</span><time>{new Date(entry.createdAt).toLocaleDateString(zh ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time></button>)}</div>}
      <button className="visual-back-link" onClick={() => setScreen('intro')}>{zh ? '返回视觉模式' : 'Back to visual mode'}</button>
    </div>
  );

  if ((screen === 'view' || screen === 'stored') && viewing) return (
    <div className={`visual-view ${screen === 'stored' ? 'is-stored' : ''}`}>
      {screen === 'stored' && <div className="visual-stored-message" role="status"><Save size={18} /><span>{zh ? '已经替你放好了。' : 'It is put away now.'}</span></div>}
      <VisualCanvas elements={viewing.elements} label={zh ? '已保存的视觉记录' : 'Saved visual entry'} />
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

