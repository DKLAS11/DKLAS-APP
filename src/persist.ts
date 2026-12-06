import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const toDate = (v: any) => (v ? new Date(v) : v);

// Per-user data (posts, playlists, likes, group chats) kept in one document: userData/{uid}.
export async function loadUserData(uid: string): Promise<any | null> {
  const snap = await getDoc(doc(db, 'userData', uid));
  if (!snap.exists()) return null;
  const d = JSON.parse(snap.data().json);
  d.posts = (d.posts || []).map((p: any) => ({
    ...p,
    timestamp: toDate(p.timestamp),
    createdAt: toDate(p.createdAt),
    comments: (p.comments || []).map((c: any) => ({ ...c, timestamp: toDate(c.timestamp) })),
  }));
  d.groupMessages = (d.groupMessages || []).map((m: any) => ({ ...m, timestamp: toDate(m.timestamp) }));
  return d;
}

export async function saveUserData(uid: string, data: unknown): Promise<void> {
  await setDoc(doc(db, 'userData', uid), { json: JSON.stringify(data), updatedAt: new Date().toISOString() });
}
