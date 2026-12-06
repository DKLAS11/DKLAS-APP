import { auth } from './firebase';

export interface AIRequest {
  kind: 'text' | 'image';
  contents: string;
  systemInstruction?: string;
}
export interface AIResponse {
  text?: string;
  image?: string | null;
}

// Calls our own server (which holds the Gemini key). The key never reaches the browser.
export async function askAI(req: AIRequest): Promise<AIResponse> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('يجب تسجيل الدخول أولاً');
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  return res.json();
}
