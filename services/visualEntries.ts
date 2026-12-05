export type VisualShape = 'circle' | 'square' | 'diamond' | 'triangle' | 'organic';
export type VisualTexture = 'smooth' | 'grain' | 'rough' | 'blur';

export interface VisualElement {
  id: string;
  shape: VisualShape;
  texture: VisualTexture;
  x: number;
  y: number;
  size: number;
  hue: number;
  saturation: number;
  lightness: number;
  opacity: number;
  rotation: number;
}

export interface VisualPoint {
  x: number;
  y: number;
}

export interface VisualStroke {
  id: string;
  hue: number;
  saturation: number;
  lightness: number;
  width: number;
  opacity: number;
  points: VisualPoint[];
}

export interface VisualEntry {
  id: string;
  createdAt: number;
  memo: string;
  parentId?: string;
  elements: VisualElement[];
  strokes: VisualStroke[];
}

const STORAGE_KEY = 'tether.visual.entries.v1';
const ENTRY_LIMIT = 30;
const ELEMENT_LIMIT = 8;
const STROKE_LIMIT = 36;
const POINT_LIMIT = 160;

const finite = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const cleanElement = (raw: Partial<VisualElement>, index: number): VisualElement => ({
  id: typeof raw.id === 'string' && raw.id.length <= 80 ? raw.id : `shape-${index}`,
  shape: ['circle', 'square', 'diamond', 'triangle', 'organic'].includes(String(raw.shape)) ? raw.shape as VisualShape : 'circle',
  texture: ['smooth', 'grain', 'rough', 'blur'].includes(String(raw.texture)) ? raw.texture as VisualTexture : 'smooth',
  x: clamp(finite(raw.x, 50), 5, 95),
  y: clamp(finite(raw.y, 50), 5, 95),
  size: clamp(finite(raw.size, 84), 24, 150),
  hue: clamp(finite(raw.hue, 18), 0, 360),
  saturation: clamp(finite(raw.saturation, 45), 0, 100),
  lightness: clamp(finite(raw.lightness, 58), 15, 90),
  opacity: clamp(finite(raw.opacity, 0.8), 0.15, 1),
  rotation: clamp(finite(raw.rotation, 0), -180, 180),
});

const cleanStroke = (raw: Partial<VisualStroke>, index: number): VisualStroke | null => {
  if (!Array.isArray(raw.points) || raw.points.length === 0) return null;
  const points = raw.points.slice(0, POINT_LIMIT).map(point => ({
    x: clamp(finite(point?.x, 50), 0, 100),
    y: clamp(finite(point?.y, 50), 0, 100),
  }));
  return {
    id: typeof raw.id === 'string' && raw.id.length <= 80 ? raw.id : `stroke-${index}`,
    hue: clamp(finite(raw.hue, 18), 0, 360),
    saturation: clamp(finite(raw.saturation, 62), 0, 100),
    lightness: clamp(finite(raw.lightness, 48), 15, 90),
    width: clamp(finite(raw.width, 3), 0.6, 12),
    opacity: clamp(finite(raw.opacity, 0.82), 0.12, 1),
    points,
  };
};

const cleanEntry = (raw: Partial<VisualEntry>): VisualEntry | null => {
  const elements = Array.isArray(raw.elements) ? raw.elements.slice(0, ELEMENT_LIMIT).map(cleanElement) : [];
  const strokes = Array.isArray(raw.strokes)
    ? raw.strokes.slice(0, STROKE_LIMIT).map(cleanStroke).filter((stroke): stroke is VisualStroke => Boolean(stroke))
    : [];
  if (elements.length === 0 && strokes.length === 0) return null;
  const createdAt = finite(raw.createdAt, Date.now());
  return {
    id: typeof raw.id === 'string' && raw.id.length <= 80 ? raw.id : `visual-${createdAt}`,
    createdAt,
    memo: typeof raw.memo === 'string' ? raw.memo.slice(0, 120) : '',
    parentId: typeof raw.parentId === 'string' && raw.parentId.length <= 80 ? raw.parentId : undefined,
    elements,
    strokes,
  };
};

export const createVisualElement = (index = 0): VisualElement => ({
  id: `shape-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  shape: index % 2 ? 'organic' : 'circle',
  texture: 'smooth',
  x: clamp(50 + (index % 3 - 1) * 14, 12, 88),
  y: clamp(50 + (index % 2 ? 10 : -6), 12, 88),
  size: index ? 68 : 104,
  hue: (18 + index * 68) % 360,
  saturation: 42,
  lightness: 58,
  opacity: 0.78,
  rotation: index * 12,
});

export const readVisualEntries = (): VisualEntry[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map(cleanEntry).filter((entry): entry is VisualEntry => Boolean(entry)).slice(0, ENTRY_LIMIT);
  } catch {
    return [];
  }
};

const writeVisualEntries = (entries: VisualEntry[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, ENTRY_LIMIT)));
    return true;
  } catch {
    return false;
  }
};

export const saveVisualEntry = (elements: VisualElement[], strokes: VisualStroke[], memo = '', parentId?: string): VisualEntry => {
  const cleanStrokes = strokes.slice(0, STROKE_LIMIT).map(cleanStroke).filter((stroke): stroke is VisualStroke => Boolean(stroke));
  const cleanElements = elements.slice(0, ELEMENT_LIMIT).map(cleanElement);
  if (cleanElements.length === 0 && cleanStrokes.length === 0) throw new Error('visual_entry_empty');
  const entry: VisualEntry = {
    id: `visual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    memo: memo.trim().slice(0, 120),
    parentId,
    elements: cleanElements,
    strokes: cleanStrokes,
  };
  if (!writeVisualEntries([entry, ...readVisualEntries()])) throw new Error('visual_storage_unavailable');
  return entry;
};

export const deleteVisualEntry = (id: string) => writeVisualEntries(readVisualEntries().filter(entry => entry.id !== id));

