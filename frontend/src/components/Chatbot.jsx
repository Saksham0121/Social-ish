import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, MessageCircle, Sparkles, Trash2, X } from 'lucide-react';
import axios from 'axios';
import { PROMPTS } from '../data/icebreakers';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const HISTORY_KEY = 'chatHistory';
const EASE_OUT = [0.23, 1, 0.32, 1];

const PERSONA = "You are Socialish, a gentle companion inside an app for introverts at social gatherings. Be calm, warm and brief (2-4 short sentences). Never pressure the user to keep talking. When it helps, point them to the app's Calm Zone (breathing, grounding, sounds), Icebreakers (conversation starters) or Find My People (matching by shared interests).";

const SUGGESTIONS = [
  "I'm nervous about a party tonight",
  'Give me an easy conversation starter',
  'Help me calm down for a minute'
];

const readHistory = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Without an API key (like the public demo) Socialish still answers kindly, using what's in the app.
const offlineReply = (text) => {
  const t = text.toLowerCase();
  if (/(start|say|talk|question|conversation|icebreak|opener)/.test(t)) {
    const [question] = pick(Object.values(PROMPTS).flat());
    return `Here's a gentle one: "${question}" Ask it, then just listen. Icebreakers has a whole deck of these.`;
  }
  if (/(calm|anxious|anxiety|nervous|panic|overwhelm|stress|scared)/.test(t)) {
    return "That's a very normal feeling. Try breathing in for 4, holding for 4, and out for 6, a few times. Calm Zone can walk you through it, and its Escape button is there if you need a polite exit.";
  }
  if (/(friend|people|match|meet|alone|lonely)/.test(t)) {
    return 'Find My People shows who nearby shares your interests, so you can start with one person rather than the whole room. No rush.';
  }
  if (/^(hi|hey|hello|yo)\b/.test(t)) return "Hi, I'm glad you're here. How's your social battery today?";
  return "I'm resting in this demo, so my answers are simple. In the full app I'm a Gemini-powered buddy. Try asking me for a conversation starter or a way to calm down.";
};

const askGemini = async (history, question) => {
  const contents = [
    { role: 'user', parts: [{ text: PERSONA }] },
    { role: 'model', parts: [{ text: "Got it. I'm here whenever you're ready." }] },
    ...history.slice(-12).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
    { role: 'user', parts: [{ text: question }] }
  ];
  const { data } = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
    { contents },
    { headers: { 'Content-Type': 'application/json' } }
  );
  return data.candidates?.[0]?.content?.parts?.[0]?.text;
};

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState(readHistory);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // storage blocked: the chat just lasts this visit
    }
  }, [history]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [history, thinking, open]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const send = async (text = draft) => {
    const question = text.trim();
    if (!question || thinking) return;
    const before = history;
    setHistory([...before, { role: 'user', content: question }]);
    setDraft('');
    setThinking(true);
    let answer;
    try {
      if (GEMINI_API_KEY) answer = await askGemini(before, question);
      else {
        await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));
        answer = offlineReply(question);
      }
    } catch (err) {
      console.error('Gemini API error:', err);
    }
    setHistory((prev) => [...prev, { role: 'model', content: answer || "I'm having trouble connecting right now. Let's try again in a moment." }]);
    setThinking(false);
  };

  const clear = () => {
    if (window.confirm('Clear this conversation?')) setHistory([]);
  };

  return (
    <>
      <AnimatePresence onExitComplete={() => buttonRef.current?.focus()}>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Ask Socialish"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.15, ease: EASE_OUT } }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            style={{ transformOrigin: 'bottom left' }}
            className="paper-card fixed inset-x-3 bottom-3 z-50 flex max-h-[min(36rem,calc(100dvh-1.5rem))] flex-col overflow-hidden sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[23rem]"
          >
            <header className="flex items-center gap-3 border-b border-paper-line bg-[var(--accent-soft)] px-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-ink)] text-paper-card">
                <Sparkles size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-darumadrop text-xl leading-tight text-ink">Ask Socialish</p>
                <p className="text-xs font-bold text-ink-soft">No rush. Reply whenever.</p>
              </div>
              {history.length > 0 && (
                <button type="button" onClick={clear} aria-label="Clear conversation" className="rounded-full p-2 text-ink-soft transition-colors hover:bg-paper-card/70 hover:text-ink">
                  <Trash2 size={18} />
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-2 text-ink-soft transition-colors hover:bg-paper-card/70 hover:text-ink">
                <X size={20} />
              </button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper px-4 py-4" aria-live="polite">
              {history.length === 0 && (
                <div className="py-4 text-center">
                  <p className="font-darumadrop text-2xl text-ink">Hi there 🌿</p>
                  <p className="mx-auto mt-1 max-w-[16rem] text-sm text-ink-soft">A quiet place to think out loud. Ask anything, or start with one of these:</p>
                  <div className="mt-4 flex flex-col items-center gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} type="button" onClick={() => send(s)} className="chip text-sm">{s}</button>
                    ))}
                  </div>
                </div>
              )}
              {history.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[0.95rem] leading-snug ${m.role === 'user' ? 'rounded-br-md bg-[var(--accent-ink)] text-paper-card' : 'rounded-bl-md border border-paper-line bg-paper-card text-ink'}`}>
                    {m.content}
                  </p>
                </motion.div>
              ))}
              {thinking && (
                <div className="flex justify-start" aria-label="Socialish is typing">
                  <span className="flex gap-1 rounded-2xl rounded-bl-md border border-paper-line bg-paper-card px-4 py-3">
                    {[0, 1, 2].map((d) => <span key={d} className="typing-dot h-2 w-2 rounded-full bg-[var(--accent)]" style={{ animationDelay: `${d * 0.15}s` }} />)}
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-paper-line bg-paper-card p-3">
              <label htmlFor="chat-input" className="sr-only">Message</label>
              <textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Type a message…"
                className="paper-input max-h-32 min-h-[44px] flex-1 resize-none [field-sizing:content]"
              />
              <button type="submit" disabled={!draft.trim() || thinking} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-ink)] text-paper-card transition-[transform,opacity] duration-150 active:scale-95 disabled:opacity-40">
                <ArrowUp size={20} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!open && (
          <motion.button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Ask Socialish"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="fixed bottom-4 left-4 z-40 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-[var(--accent-ink)] px-4 font-extrabold text-paper-card shadow-lg transition-shadow hover:shadow-xl sm:bottom-5 sm:left-5"
          >
            <MessageCircle size={22} className="shrink-0" />
            <span className="hidden pr-1 sm:inline">Ask Socialish</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
