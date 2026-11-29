/** The player's own background track. Stored only in this browser (IndexedDB); never uploaded or shipped. */
const DB = 'nine-lives';
const STORE = 'music';
export const MAX_TRACK_BYTES = 30 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export type SaveResult = { ok: true; name: string } | { ok: false; reason: string };

export function validateTrack(file: { size: number; type: string; name: string }): string | null {
  if (file.size > MAX_TRACK_BYTES) return 'That file is larger than 30 MB. Pick a shorter track.';
  if (file.type && !file.type.startsWith('audio/') && !/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(file.name)) return 'That does not look like an audio file.';
  return null;
}

export async function saveTrack(file: File): Promise<SaveResult> {
  const bad = validateTrack(file);
  if (bad) return { ok: false, reason: bad };
  try {
    await tx('readwrite', (s) => s.put(file, 'track'));
    return { ok: true, name: file.name.slice(0, 120) };
  } catch {
    return { ok: false, reason: 'This browser would not store the file. It will play only until you close the tab.' };
  }
}

export async function loadTrack(): Promise<Blob | null> {
  try {
    return ((await tx('readonly', (s) => s.get('track'))) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function clearTrack(): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete('track'));
  } catch {
    /* nothing stored */
  }
}

export async function decodeTrack(ctx: AudioContext, blob: Blob): Promise<AudioBuffer | null> {
  try {
    return await ctx.decodeAudioData(await blob.arrayBuffer());
  } catch {
    return null;
  }
}
