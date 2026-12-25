export interface ReflectionNote {
  id: number;
  timestamp: number;
  feeling: string;
  exerciseTitle: string;
  text: string;
  takeaway: string;
  valence: number;
  arousal: number;
  uid?: string;
}

const KEY = 'tether_reflection_notes';

export const readOwnReflectionNotes = (uid?: string): ReflectionNote[] => {
  if (!uid) return [];
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    return all.filter(note => note.uid === uid);
  } catch {
    return [];
  }
};

export const appendReflectionNote = (uid: string | undefined, note: ReflectionNote): boolean => {
  if (!uid) return false;
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    const record = { ...note, uid };
    localStorage.setItem(KEY, JSON.stringify([record, ...all].slice(0, 60)));
    return true;
  } catch {
    return false;
  }
};

export const deleteReflectionNote = (uid: string | undefined, id: number): boolean => {
  if (!uid) return false;
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    const remaining = all.filter(note => note.uid !== uid || note.id !== id);
    if (remaining.length === all.length) return false;
    localStorage.setItem(KEY, JSON.stringify(remaining));
    return true;
  } catch {
    return false;
  }
};
