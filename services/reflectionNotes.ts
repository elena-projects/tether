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
  owner?: string;
}

const KEY = 'tether_reflection_notes';

const currentIdentity = () => ({
  uid: (typeof localStorage !== 'undefined' && localStorage.getItem('tether_uid')) || '',
  owner: ((typeof localStorage !== 'undefined' && localStorage.getItem('tether_username')) || '').trim(),
});

export const readOwnReflectionNotes = (): ReflectionNote[] => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    const { uid, owner } = currentIdentity();
    if (!uid && !owner) return [];
    return all.filter(note => (uid && note.uid === uid) || (owner && note.owner?.toLowerCase() === owner.toLowerCase()));
  } catch {
    return [];
  }
};

export const appendReflectionNote = (note: ReflectionNote): boolean => {
  try {
    const { uid, owner } = currentIdentity();
    if (!uid && !owner) return false;
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    const record = { ...note, uid: uid || undefined, owner: owner || undefined };
    localStorage.setItem(KEY, JSON.stringify([record, ...all].slice(0, 60)));
    return true;
  } catch {
    return false;
  }
};

export const deleteReflectionNote = (id: number): boolean => {
  try {
    const ownIds = new Set(readOwnReflectionNotes().map(note => note.id));
    if (!ownIds.has(id)) return false;
    const all = JSON.parse(localStorage.getItem(KEY) || '[]') as ReflectionNote[];
    localStorage.setItem(KEY, JSON.stringify(all.filter(note => note.id !== id)));
    return true;
  } catch {
    return false;
  }
};
