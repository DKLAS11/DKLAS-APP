import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calculator, Lock, Gamepad2, ShoppingBag, X, Delete, Plus, Minus, Trash2, Copy, Eye, EyeOff, Search, Check, Coins, Gift, Wrench } from "lucide-react";
import {
  TicTacToe, MathQuiz, MemoryGame, SnakeGame, TypingGame, RPSGame, GuessNumberGame,
  ReflexGame, ColorGame, MinesGame, Game2048, AimGame, SequenceGame, AIStoryGame,
} from "./Games";

type Props = { isDarkMode: boolean; themeColor: string; uid: string };

const theme = (d: boolean) => ({
  text: d ? "text-[#f9f7f2]" : "text-[#4e342e]",
  mute: d ? "text-[#c8ad7f]/60" : "text-[#a1887f]",
  card: d ? "bg-white/5 border-[#c8ad7f]/15" : "bg-white/80 border-[#8d6e63]/10",
  field: d ? "bg-white/5 border-[#c8ad7f]/20 text-[#f9f7f2] placeholder-[#c8ad7f]/40" : "bg-white border-[#8d6e63]/20 text-[#4e342e] placeholder-[#a1887f]/60",
});

function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ } }, [key, v]);
  return [v, setV] as const;
}

function Sheet({ title, onClose, d, children }: { title: string; onClose: () => void; d: boolean; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
      className={`fixed inset-0 z-[150] overflow-y-auto ${d ? "bg-[#1a1412] text-[#f9f7f2]" : "bg-[#f9f7f2] text-[#4e342e]"}`}
    >
      <div className="max-w-lg mx-auto p-5 pb-24">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold">{title}</h2>
          <button onClick={onClose} aria-label="إغلاق" className={`p-2 rounded-full ${d ? "hover:bg-white/10" : "hover:bg-black/5"}`}><X className="w-6 h-6" /></button>
        </div>
        {children}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Calculator */
function evaluate(src: string): number | null {
  const t = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s/g, "");
  const tokens = t.match(/\d+\.?\d*|\.\d+|[-+*/%()]/g);
  if (!tokens || tokens.join("") !== t) return null;
  let i = 0;
  const peek = () => tokens[i];
  const expr = (): number => { let v = term(); while (peek() === "+" || peek() === "-") { const o = tokens[i++]; const r = term(); v = o === "+" ? v + r : v - r; } return v; };
  const term = (): number => { let v = unary(); while (peek() === "*" || peek() === "/") { const o = tokens[i++]; const r = unary(); v = o === "*" ? v * r : v / r; } return v; };
  const unary = (): number => { if (peek() === "-") { i++; return -unary(); } if (peek() === "+") { i++; return unary(); } return post(); };
  const post = (): number => { let v = prim(); while (peek() === "%") { i++; v /= 100; } return v; };
  const prim = (): number => {
    const k = tokens[i++];
    if (k === undefined) throw new Error("end");
    if (k === "(") { const v = expr(); if (tokens[i++] !== ")") throw new Error("paren"); return v; }
    const n = parseFloat(k);
    if (isNaN(n)) throw new Error("nan");
    return n;
  };
  try { const v = expr(); return i === tokens.length && isFinite(v) ? v : null; } catch { return null; }
}
const fmtNum = (n: number) => String(parseFloat(n.toPrecision(12)));

function CalculatorApp({ d, themeColor }: { d: boolean; themeColor: string }) {
  const t = theme(d);
  const [expr, setExpr] = useState("");
  const [history, setHistory] = useState<{ e: string; r: string }[]>([]);
  const [error, setError] = useState(false);
  const isOp = (c: string) => "+−×÷".includes(c);
  const press = (k: string) => {
    setError(false);
    if (k === "C") return setExpr("");
    if (k === "⌫") return setExpr(e => e.slice(0, -1));
    if (k === "=") {
      const v = evaluate(expr);
      if (v === null) { if (expr) setError(true); return; }
      const r = fmtNum(v);
      setHistory(h => [{ e: expr, r }, ...h].slice(0, 6));
      return setExpr(r);
    }
    setExpr(e => {
      const last = e.slice(-1);
      if (isOp(k)) { if (!e) return k === "−" ? k : e; return isOp(last) ? e.slice(0, -1) + k : e + k; }
      if (k === "." ) { const cur = e.split(/[+−×÷()]/).pop() || ""; return cur.includes(".") ? e : e + (cur ? "." : "0."); }
      return e + k;
    });
  };
  const preview = useMemo(() => { const v = evaluate(expr); return v !== null && /[+−×÷%]/.test(expr) ? fmtNum(v) : ""; }, [expr]);
  const keys = ["C", "(", ")", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "%", "0", ".", "="];
  return (
    <div>
      <div dir="ltr" className={`rounded-3xl border p-5 mb-4 text-right ${t.card}`}>
        <div className={`min-h-6 text-sm ${t.mute}`}>{preview && `= ${preview}`}</div>
        <div className="text-4xl font-bold break-all min-h-12" aria-live="polite">{error ? "خطأ في العملية" : expr || "0"}</div>
      </div>
      <div dir="ltr" className="grid grid-cols-4 gap-3">
        {keys.map(k => {
          const op = isOp(k) || k === "="; const clear = k === "C";
          return (
            <button key={k} onClick={() => press(k)}
              className={`h-16 rounded-2xl text-xl font-bold transition-transform active:scale-95 border ${op ? "text-white border-transparent" : clear ? "text-red-500 " + t.card : t.card + " " + t.text}`}
              style={op ? { backgroundColor: themeColor } : undefined}>{k}</button>
          );
        })}
        <button onClick={() => press("⌫")} aria-label="مسح" className={`col-span-4 h-12 rounded-2xl border flex items-center justify-center ${t.card}`}><Delete className="w-5 h-5" /></button>
      </div>
      {history.length > 0 && (
        <div dir="ltr" className="mt-6 space-y-2">
          <p className={`text-xs font-bold ${t.mute}`}>آخر العمليات</p>
          {history.map((h, i) => (
            <button key={i} onClick={() => setExpr(h.r)} className={`w-full flex justify-between rounded-xl border px-4 py-2 text-sm ${t.card}`}><span className={t.mute}>{h.e}</span><b>{h.r}</b></button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Vault (AES-GCM, PIN-derived key) */
const enc = new TextEncoder(); const dec = new TextDecoder();
const b64 = (b: ArrayBuffer | Uint8Array) => {
  const a = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pin: string, salt: BufferSource) {
  const km = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200000, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function seal(key: CryptoKey, data: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(data)));
  return { iv: b64(iv), ct: b64(ct) };
}
async function open(key: CryptoKey, p: { iv: string; ct: string }) {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(p.iv) }, key, unb64(p.ct));
  return JSON.parse(dec.decode(pt));
}
type VaultItem = { id: string; title: string; secret: string };

function VaultApp({ d, themeColor, uid }: { d: boolean; themeColor: string; uid: string }) {
  const t = theme(d);
  const KEY = `dklas-vault-${uid}`;
  const [stored, setStored] = useState<{ salt: string; iv: string; ct: string } | null>(() => { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch { return null; } });
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [pin, setPin] = useState(""); const [pin2, setPin2] = useState("");
  const [msg, setMsg] = useState(""); const [fails, setFails] = useState(0); const [lockedUntil, setLockedUntil] = useState(0);
  const [title, setTitle] = useState(""); const [secret, setSecret] = useState("");
  const [shown, setShown] = useState<Record<string, boolean>>({}); const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [resetAsk, setResetAsk] = useState(false); const [copied, setCopied] = useState<string | null>(null);

  const persist = async (k: CryptoKey, list: VaultItem[], salt: string) => {
    const sealed = await seal(k, list);
    const next = { salt, ...sealed };
    localStorage.setItem(KEY, JSON.stringify(next)); setStored(next);
  };
  const create = async () => {
    if (!/^\d{4,12}$/.test(pin)) return setMsg("الرمز لازم يكون من ٤ إلى ١٢ رقم.");
    if (pin !== pin2) return setMsg("الرمزان غير متطابقين.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const k = await deriveKey(pin, salt);
    await persist(k, [], b64(salt)); setKey(k); setItems([]); setPin(""); setPin2(""); setMsg("");
  };
  const unlock = async () => {
    if (!stored) return;
    if (Date.now() < lockedUntil) return setMsg("محاولات كثيرة، انتظر نصف دقيقة.");
    try {
      const k = await deriveKey(pin, unb64(stored.salt));
      const list = await open(k, stored);
      setKey(k); setItems(list); setPin(""); setMsg(""); setFails(0);
    } catch {
      const f = fails + 1; setFails(f); setPin("");
      if (f >= 5) { setLockedUntil(Date.now() + 30000); setFails(0); setMsg("٥ محاولات خاطئة. انتظر ٣٠ ثانية."); } else setMsg("الرمز غير صحيح.");
    }
  };
  const update = async (list: VaultItem[]) => { setItems(list); if (key && stored) await persist(key, list, stored.salt); };
  const add = async () => {
    if (!title.trim() || !secret.trim()) return;
    await update([{ id: String(Date.now()), title: title.trim(), secret }, ...items]); setTitle(""); setSecret("");
  };
  const copy = async (it: VaultItem) => { try { await navigator.clipboard.writeText(it.secret); setCopied(it.id); setTimeout(() => setCopied(null), 1500); } catch { /* clipboard blocked */ } };
  const lock = () => { setKey(null); setItems([]); setShown({}); };
  const resetVault = () => { localStorage.removeItem(KEY); setStored(null); lock(); setResetAsk(false); setMsg(""); };

  const input = `w-full rounded-2xl border px-4 py-3 outline-none ${t.field}`;
  const primary = "w-full py-3 rounded-2xl font-bold text-white active:scale-95 transition-transform";

  if (!stored) return (
    <div className="space-y-4">
      <div className={`rounded-3xl border p-5 ${t.card}`}>
        <Lock className="w-8 h-8 mb-3" style={{ color: themeColor }} />
        <h3 className="font-bold text-lg mb-1">أنشئ خزنتك</h3>
        <p className={`text-sm ${t.mute}`}>كل ما تحفظه يتشفّر على جهازك برمز PIN. إذا نسيت الرمز ما يمكن استرجاع البيانات.</p>
      </div>
      <input dir="ltr" type="password" inputMode="numeric" autoComplete="new-password" placeholder="رمز PIN (٤–١٢ رقم)" value={pin} onChange={e => setPin(e.target.value)} className={input} />
      <input dir="ltr" type="password" inputMode="numeric" autoComplete="new-password" placeholder="أعد كتابة الرمز" value={pin2} onChange={e => setPin2(e.target.value)} className={input} />
      {msg && <p className="text-sm text-red-500" role="alert">{msg}</p>}
      <button onClick={create} className={primary} style={{ backgroundColor: themeColor }}>إنشاء الخزنة</button>
    </div>
  );

  if (!key) return (
    <div className="space-y-4">
      <div className={`rounded-3xl border p-5 text-center ${t.card}`}>
        <Lock className="w-10 h-10 mx-auto mb-3" style={{ color: themeColor }} />
        <h3 className="font-bold text-lg">الخزنة مقفلة</h3>
      </div>
      <input dir="ltr" type="password" inputMode="numeric" autoComplete="current-password" placeholder="رمز PIN" value={pin}
        onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === "Enter" && unlock()} className={`${input} text-center text-xl tracking-widest`} />
      {msg && <p className="text-sm text-red-500" role="alert">{msg}</p>}
      <button onClick={unlock} className={primary} style={{ backgroundColor: themeColor }}>فتح</button>
      {!resetAsk ? (
        <button onClick={() => setResetAsk(true)} className={`w-full text-sm ${t.mute}`}>نسيت الرمز؟</button>
      ) : (
        <div className={`rounded-2xl border p-4 space-y-3 ${t.card}`}>
          <p className="text-sm">الحل الوحيد هو مسح الخزنة بكل محتوياتها وإنشاء وحدة جديدة.</p>
          <div className="flex gap-2">
            <button onClick={resetVault} className="flex-1 py-2 rounded-xl bg-red-600 text-white font-bold">مسح الخزنة</button>
            <button onClick={() => setResetAsk(false)} className={`flex-1 py-2 rounded-xl border ${t.card}`}>إلغاء</button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className={`text-sm ${t.mute}`}>{items.length} عنصر محمي</span>
        <button onClick={lock} className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold ${t.card}`}><Lock className="w-4 h-4" />قفل الخزنة</button>
      </div>
      <div className={`rounded-3xl border p-4 space-y-3 ${t.card}`}>
        <input placeholder="العنوان (مثال: حساب البنك)" value={title} onChange={e => setTitle(e.target.value)} className={input} />
        <textarea placeholder="السر أو الملاحظة" rows={3} value={secret} onChange={e => setSecret(e.target.value)} className={input} />
        <button onClick={add} disabled={!title.trim() || !secret.trim()} className={`${primary} disabled:opacity-40 flex items-center justify-center gap-2`} style={{ backgroundColor: themeColor }}><Plus className="w-5 h-5" />حفظ في الخزنة</button>
      </div>
      {items.length === 0 && <p className={`text-center py-8 ${t.mute}`}>خزنتك فاضية. أضف أول عنصر.</p>}
      {items.map(it => (
        <div key={it.id} className={`rounded-2xl border p-4 ${t.card}`}>
          <div className="flex items-center justify-between gap-2">
            <b className="truncate">{it.title}</b>
            <div className="flex items-center gap-1">
              <button aria-label="إظهار أو إخفاء" onClick={() => setShown(s => ({ ...s, [it.id]: !s[it.id] }))} className="p-2 rounded-lg">{shown[it.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              <button aria-label="نسخ" onClick={() => copy(it)} className="p-2 rounded-lg">{copied === it.id ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}</button>
              {confirmDel === it.id ? (
                <button onClick={() => { update(items.filter(x => x.id !== it.id)); setConfirmDel(null); }} className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold">تأكيد الحذف</button>
              ) : (
                <button aria-label="حذف" onClick={() => setConfirmDel(it.id)} className="p-2 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
              )}
            </div>
          </div>
          <p dir="auto" className={`mt-2 text-sm whitespace-pre-wrap break-all ${shown[it.id] ? "" : t.mute}`}>{shown[it.id] ? it.secret : "••••••••••"}</p>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Games */
type GameDef = { id: string; title: string; desc: string; emoji: string; cat: "quick" | "challenge" | "ai"; color: string };
const GAMES: GameDef[] = [
  { id: "ttt", title: "إكس أو", desc: "لاعبين على نفس الجهاز", emoji: "❌", cat: "quick", color: "#3b82f6" },
  { id: "memory", title: "ذاكرة الصور", desc: "اختبر قوة ذاكرتك", emoji: "🧠", cat: "quick", color: "#a855f7" },
  { id: "snake", title: "الثعبان", desc: "اللعبة الشهيرة", emoji: "🐍", cat: "quick", color: "#10b981" },
  { id: "2048", title: "2048", desc: "اجمع الأرقام", emoji: "🔢", cat: "quick", color: "#f97316" },
  { id: "mines", title: "كنس الألغام", desc: "احذر من الانفجار", emoji: "💣", cat: "quick", color: "#ef4444" },
  { id: "typing", title: "سرعة الكتابة", desc: "كم كلمة بالدقيقة؟", emoji: "⌨️", cat: "challenge", color: "#6366f1" },
  { id: "math", title: "تحدي الحساب", desc: "مسائل بالسرعة", emoji: "➗", cat: "challenge", color: "#06b6d4" },
  { id: "reflex", title: "المنعكسات", desc: "اضغط بأسرع ما يمكن", emoji: "⚡", cat: "challenge", color: "#f43f5e" },
  { id: "color", title: "تطابق الألوان", desc: "لا تدع الألوان تخدعك", emoji: "🎨", cat: "challenge", color: "#ec4899" },
  { id: "aim", title: "التصويب", desc: "أصب الأهداف", emoji: "🎯", cat: "challenge", color: "#f59e0b" },
  { id: "sequence", title: "تتابع الأرقام", desc: "تذكر التسلسل", emoji: "🔁", cat: "challenge", color: "#84cc16" },
  { id: "ai-ttt", title: "إكس أو ضد الذكاء", desc: "هل تهزم الحاسوب؟", emoji: "🤖", cat: "ai", color: "#64748b" },
  { id: "ai-rps", title: "حجر ورقة مقص", desc: "ضد الذكاء الاصطناعي", emoji: "✂️", cat: "ai", color: "#78716c" },
  { id: "ai-guess", title: "خمن الرقم", desc: "تلميحات ذكية", emoji: "❓", cat: "ai", color: "#737373" },
  { id: "ai-story", title: "مؤلف القصص", desc: "أكمل القصة مع الذكاء", emoji: "📖", cat: "ai", color: "#047857" },
];
const CATS: [string, string][] = [["all", "الكل"], ["quick", "سريعة"], ["challenge", "تحدي"], ["ai", "ضد الذكاء"]];

function renderGame(id: string, d: boolean) {
  switch (id) {
    case "ttt": case "ai-ttt": return <TicTacToe gameId={id} isDarkMode={d} />;
    case "memory": return <MemoryGame isDarkMode={d} />;
    case "snake": return <SnakeGame isDarkMode={d} />;
    case "2048": return <Game2048 isDarkMode={d} />;
    case "mines": return <MinesGame isDarkMode={d} />;
    case "typing": return <TypingGame isDarkMode={d} />;
    case "math": return <MathQuiz isDarkMode={d} />;
    case "reflex": return <ReflexGame isDarkMode={d} />;
    case "color": return <ColorGame isDarkMode={d} />;
    case "aim": return <AimGame isDarkMode={d} />;
    case "sequence": return <SequenceGame isDarkMode={d} />;
    case "ai-rps": return <RPSGame isDarkMode={d} />;
    case "ai-guess": return <GuessNumberGame isDarkMode={d} />;
    case "ai-story": return <AIStoryGame isDarkMode={d} />;
    default: return null;
  }
}

function GamesSection({ d, themeColor, onPlay }: { d: boolean; themeColor: string; onPlay: (g: GameDef) => void }) {
  const t = theme(d);
  const [cat, setCat] = useState("all");
  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATS.map(([id, label]) => (
          <button key={id} onClick={() => setCat(id)} className={`px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border ${cat === id ? "text-white border-transparent" : t.card}`}
            style={cat === id ? { backgroundColor: themeColor } : undefined}>{label}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {GAMES.filter(g => cat === "all" || g.cat === cat).map(g => (
          <button key={g.id} onClick={() => onPlay(g)} className={`text-right rounded-3xl border p-4 transition-transform active:scale-95 ${t.card}`}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mb-3" style={{ backgroundColor: g.color + "26" }}>{g.emoji}</div>
            <div className="font-bold text-sm">{g.title}</div>
            <div className={`text-[11px] mt-1 ${t.mute}`}>{g.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Store (virtual items, in-app coins) */
type Product = { id: string; name: string; desc: string; price: number; cat: string; emoji: string };
const PRODUCTS: Product[] = [
  { id: "frame-gold", name: "إطار ذهبي", desc: "إطار فاخر لصورتك الشخصية", price: 300, cat: "frames", emoji: "🖼️" },
  { id: "frame-neon", name: "إطار نيون", desc: "توهج عصري حول صورتك", price: 250, cat: "frames", emoji: "💠" },
  { id: "frame-royal", name: "إطار ملكي", desc: "تاج وزخارف أنيقة", price: 500, cat: "frames", emoji: "👑" },
  { id: "stk-smile", name: "ملصقات الابتسامة", desc: "٢٠ ملصق تعبيري للدردشة", price: 120, cat: "stickers", emoji: "😄" },
  { id: "stk-ramadan", name: "ملصقات المناسبات", desc: "تهاني وأعياد ومناسبات", price: 150, cat: "stickers", emoji: "🌙" },
  { id: "stk-animals", name: "ملصقات الحيوانات", desc: "حيوانات لطيفة ومضحكة", price: 120, cat: "stickers", emoji: "🐱" },
  { id: "theme-sunset", name: "ثيم الغروب", desc: "ألوان دافئة للتطبيق", price: 200, cat: "themes", emoji: "🌅" },
  { id: "theme-ocean", name: "ثيم المحيط", desc: "درجات الأزرق الهادئة", price: 200, cat: "themes", emoji: "🌊" },
  { id: "theme-forest", name: "ثيم الغابة", desc: "أخضر مريح للعين", price: 200, cat: "themes", emoji: "🌲" },
  { id: "boost-ai", name: "حزمة طلبات الذكاء", desc: "٥٠ طلب إضافي لبوت DBot", price: 350, cat: "boosts", emoji: "🤖" },
  { id: "boost-badge", name: "شارة VIP", desc: "شارة مميزة بجانب اسمك", price: 600, cat: "boosts", emoji: "⭐" },
  { id: "boost-story", name: "قصص بلا حدود", desc: "انشر قصص أكثر كل يوم", price: 280, cat: "boosts", emoji: "📸" },
];
const SCATS: [string, string][] = [["all", "الكل"], ["frames", "إطارات"], ["stickers", "ملصقات"], ["themes", "ثيمات"], ["boosts", "تعزيزات"], ["owned", "مشترياتي"]];

function StoreSection({ d, themeColor, uid }: { d: boolean; themeColor: string; uid: string }) {
  const t = theme(d);
  const [wallet, setWallet] = useStored(`dklas-store-${uid}`, { coins: 1000, owned: [] as string[], lastClaim: "" });
  const [cart, setCart] = useState<string[]>([]);
  const [cat, setCat] = useState("all"); const [q, setQ] = useState(""); const [toast, setToast] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };
  const list = PRODUCTS.filter(p => (cat === "all" || (cat === "owned" ? wallet.owned.includes(p.id) : p.cat === cat)) && (!q.trim() || p.name.includes(q.trim())));
  const cartItems = PRODUCTS.filter(p => cart.includes(p.id));
  const total = cartItems.reduce((s, p) => s + p.price, 0);
  const toggle = (id: string) => setCart(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id]));
  const checkout = () => {
    if (total > wallet.coins) return say("رصيدك ما يكفي.");
    setWallet(w => ({ ...w, coins: w.coins - total, owned: [...w.owned, ...cart] }));
    setCart([]); say("تمت عملية الشراء بنجاح!");
  };
  const claim = () => { if (wallet.lastClaim === today) return; setWallet(w => ({ ...w, coins: w.coins + 100, lastClaim: today })); say("حصلت على ١٠٠ نقطة!"); };

  return (
    <div className="space-y-5 pb-4">
      <div className={`rounded-3xl border p-4 flex items-center justify-between ${t.card}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: themeColor + "26", color: themeColor }}><Coins className="w-6 h-6" /></div>
          <div><div className={`text-xs ${t.mute}`}>رصيدك</div><div className="text-xl font-bold">{wallet.coins.toLocaleString("en-US")} نقطة</div></div>
        </div>
        <button onClick={claim} disabled={wallet.lastClaim === today} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white disabled:opacity-40" style={{ backgroundColor: themeColor }}>
          <Gift className="w-4 h-4" />{wallet.lastClaim === today ? "رجع بكرة" : "مكافأة اليوم"}
        </button>
      </div>
      <div className="relative">
        <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 right-4 ${t.mute}`} />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث عن منتج" className={`w-full rounded-2xl border pr-11 pl-4 py-3 outline-none ${t.field}`} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {SCATS.map(([id, label]) => (
          <button key={id} onClick={() => setCat(id)} className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border ${cat === id ? "text-white border-transparent" : t.card}`} style={cat === id ? { backgroundColor: themeColor } : undefined}>{label}</button>
        ))}
      </div>
      {list.length === 0 && <p className={`text-center py-10 ${t.mute}`}>ما فيه منتجات هنا.</p>}
      <div className="grid grid-cols-2 gap-3">
        {list.map(p => {
          const owned = wallet.owned.includes(p.id); const inCart = cart.includes(p.id);
          return (
            <div key={p.id} className={`rounded-3xl border p-4 flex flex-col ${t.card}`}>
              <div className="w-full h-20 rounded-2xl flex items-center justify-center text-4xl mb-3" style={{ backgroundColor: themeColor + "1f" }}>{p.emoji}</div>
              <b className="text-sm">{p.name}</b>
              <p className={`text-[11px] mt-1 mb-3 flex-1 ${t.mute}`}>{p.desc}</p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold flex items-center gap-1"><Coins className="w-3.5 h-3.5" />{p.price}</span>
                {owned ? <span className="text-xs font-bold text-green-500 flex items-center gap-1"><Check className="w-4 h-4" />مملوك</span> : (
                  <button onClick={() => toggle(p.id)} aria-label={inCart ? "إزالة من السلة" : "أضف للسلة"} className={`w-9 h-9 rounded-xl flex items-center justify-center border ${inCart ? "text-white border-transparent" : t.card}`} style={inCart ? { backgroundColor: themeColor } : undefined}>
                    {inCart ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <AnimatePresence>
        {cartItems.length > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className={`fixed bottom-28 left-5 right-5 max-w-lg mx-auto z-[120] rounded-3xl border p-4 shadow-2xl backdrop-blur-xl ${d ? "bg-[#1a1412]/95 border-[#c8ad7f]/25" : "bg-white/95 border-[#8d6e63]/15"}`}>
            <div className="flex items-center justify-between mb-3 text-sm"><span>{cartItems.length} منتجات في السلة</span><b>{total} نقطة</b></div>
            <button onClick={checkout} className="w-full py-3 rounded-2xl font-bold text-white" style={{ backgroundColor: total > wallet.coins ? "#9ca3af" : themeColor }}>
              {total > wallet.coins ? "رصيدك ما يكفي" : "إتمام الشراء"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {toast && <div role="status" className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] px-5 py-3 rounded-2xl bg-black/85 text-white text-sm font-bold">{toast}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Hub */
type ToolDef = { id: string; title: string; desc: string; icon: React.ReactNode; color: string };
// To add a new app later: add an entry here and a case in renderTool().
const TOOLS: ToolDef[] = [
  { id: "calc", title: "الآلة الحاسبة", desc: "حساب سريع مع سجل العمليات", icon: <Calculator className="w-7 h-7" />, color: "#3b82f6" },
  { id: "vault", title: "الخزنة", desc: "احفظ أسرارك مشفّرة برمز PIN", icon: <Lock className="w-7 h-7" />, color: "#10b981" },
];

export default function AppsHub({ isDarkMode: d, themeColor, uid }: Props) {
  const t = theme(d);
  const [section, setSection] = useState<"tools" | "games" | "store">("tools");
  const [tool, setTool] = useState<ToolDef | null>(null);
  const [game, setGame] = useState<GameDef | null>(null);
  const tabs: [typeof section, string, React.ReactNode][] = [
    ["tools", "الأدوات", <Wrench key="w" className="w-4 h-4" />],
    ["games", "الألعاب", <Gamepad2 key="g" className="w-4 h-4" />],
    ["store", "المتجر", <ShoppingBag key="s" className="w-4 h-4" />],
  ];
  return (
    <div className="space-y-6 pb-32">
      <div>
        <h2 className="text-3xl font-serif font-bold">التطبيقات</h2>
        <p className={t.mute}>أدواتك وألعابك ومتجرك في مكان واحد</p>
      </div>
      <div className={`grid grid-cols-3 gap-1 p-1 rounded-2xl border ${t.card}`} role="tablist">
        {tabs.map(([id, label, icon]) => (
          <button key={id} role="tab" aria-selected={section === id} onClick={() => setSection(id)}
            className={`py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${section === id ? "text-white" : t.mute}`}
            style={section === id ? { backgroundColor: themeColor } : undefined}>{icon}{label}</button>
        ))}
      </div>

      {section === "tools" && (
        <div className="grid grid-cols-2 gap-3">
          {TOOLS.map(a => (
            <button key={a.id} onClick={() => setTool(a)} className={`text-right rounded-3xl border p-5 transition-transform active:scale-95 ${t.card}`}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: a.color + "26", color: a.color }}>{a.icon}</div>
              <div className="font-bold">{a.title}</div>
              <div className={`text-xs mt-1 ${t.mute}`}>{a.desc}</div>
            </button>
          ))}
        </div>
      )}
      {section === "games" && <GamesSection d={d} themeColor={themeColor} onPlay={setGame} />}
      {section === "store" && <StoreSection d={d} themeColor={themeColor} uid={uid} />}

      <AnimatePresence>
        {tool && (
          <Sheet key="tool" title={tool.title} onClose={() => setTool(null)} d={d}>
            {tool.id === "calc" ? <CalculatorApp d={d} themeColor={themeColor} /> : <VaultApp d={d} themeColor={themeColor} uid={uid} />}
          </Sheet>
        )}
        {game && (
          <Sheet key="game" title={game.title} onClose={() => setGame(null)} d={d}>
            <div className={`rounded-3xl border p-4 min-h-[420px] flex flex-col items-center justify-center ${t.card}`}>{renderGame(game.id, d)}</div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
