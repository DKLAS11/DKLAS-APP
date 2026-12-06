import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import app from './firebase';

const storage = getStorage(app);

// Uploads a data: URL to Firebase Storage and returns its download URL.
// Any other value (empty, http URL) is returned unchanged.
export async function uploadDataUrl(value: string, folder: string, uid: string): Promise<string> {
  if (!value || !value.startsWith('data:')) return value;
  const mime = value.slice(5, value.indexOf(';')) || 'application/octet-stream';
  const ext = (mime.split('/')[1] || 'bin').split('+')[0];
  const r = ref(storage, `users/${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
  await uploadString(r, value, 'data_url');
  return getDownloadURL(r);
}

// Walks any object/array and replaces every embedded data: URL with a Storage URL.
export async function uploadEmbeddedMedia<T>(input: T, uid: string): Promise<{ data: T; changed: boolean }> {
  const cache = new Map<string, string>();
  let changed = false;
  const walk = async (v: any): Promise<any> => {
    if (typeof v === 'string') {
      if (!v.startsWith('data:')) return v;
      if (!cache.has(v)) cache.set(v, await uploadDataUrl(v, 'media', uid));
      changed = true;
      return cache.get(v);
    }
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      const out: any = {};
      for (const k of Object.keys(v)) out[k] = await walk(v[k]);
      return out;
    }
    return v;
  };
  const data = await walk(input);
  return { data, changed };
}
