"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Bot, Loader2, MessageCircle, Minus, RotateCcw, Send, ShoppingCart, Sparkles, X } from "lucide-react";
import { useCart } from "../CartProvider";
import { formatKES } from "@/lib/format";

type ChatProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  effectivePrice: number;
  stock: number;
  availability: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  unit: string;
  image: string | null;
  category: { name: string; slug: string };
};
type Msg = {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ChatProduct[];
  links?: { label: string; href: string }[];
  notice?: string;
  error?: boolean;
};
type Config = { welcome: string; suggestions: string[]; mode: "ai" | "smart-search" };

const STORE_KEY = "bw_chat_v1";
const uid = () => Math.random().toString(36).slice(2, 10);

/** Renders assistant text safely (no HTML injection): bullets, **bold**, and site-relative links. */
function RichText({ text }: { text: string }) {
  const lines = text.split(/\n+/);
  const inline = (s: string, key: string) => {
    // only whitelisted on-site paths become links
    const parts = s.split(/(\*\*[^*]+\*\*|\/(?:products|categories|shop|cart|checkout|track|contact|account|returns|about)(?:[/?][a-zA-Z0-9\-/?=&]*)?)/g);
    return parts.map((p, i) => {
      if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={`${key}-${i}`}>{p.slice(2, -2)}</strong>;
      if (p.startsWith("/") && i % 2 === 1) {
        const href = p.replace(/[.,]+$/, "");
        return (
          <Link key={`${key}-${i}`} href={href} className="font-semibold text-brand-dark underline underline-offset-2">
            {href}
          </Link>
        );
      }
      return <span key={`${key}-${i}`}>{p}</span>;
    });
  };
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      const items = list;
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-1 list-disc space-y-0.5 pl-4">
          {items.map((li, i) => (
            <li key={i}>{inline(li, `li-${blocks.length}-${i}`)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  lines.forEach((l, i) => {
    const m = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/.exec(l);
    if (m) list.push(m[1]);
    else {
      flush();
      blocks.push(
        <p key={`p-${i}`} className="mb-1 last:mb-0">
          {inline(l, `p-${i}`)}
        </p>,
      );
    }
  });
  flush();
  return <>{blocks}</>;
}

function ChatProductCard({ p }: { p: ChatProduct }) {
  const { add } = useCart();
  const [busy, setBusy] = useState(false);
  const out = p.availability === "OUT_OF_STOCK";
  return (
    <div className="flex gap-3 rounded-lg border border-char/10 bg-white p-2.5">
      <Link href={`/products/${p.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-sand">
        {p.image && <Image src={p.image} alt={p.name} fill sizes="64px" unoptimized className="object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/products/${p.slug}`} className="line-clamp-2 text-[13px] font-semibold leading-tight text-ink hover:text-brand">
          {p.name}
        </Link>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-sm font-bold">{formatKES(p.effectivePrice)}</span>
          {p.discountPrice != null && p.discountPrice < p.price && <span className="text-[11px] text-steel line-through">{formatKES(p.price)}</span>}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className={`text-[11px] font-medium ${out ? "text-bad" : p.availability === "LOW_STOCK" ? "text-warn" : "text-ok"}`}>
            {out ? "Out of stock" : p.availability === "LOW_STOCK" ? `Only ${p.stock} left` : "In stock"}
          </span>
          <button
            disabled={out || busy}
            onClick={async () => {
              setBusy(true);
              await add(p.id, 1, p.name);
              setBusy(false);
            }}
            className="inline-flex items-center gap-1 rounded-md bg-brand px-2.5 py-1.5 text-[11px] font-bold uppercase text-white hover:bg-brand-dark disabled:opacity-40"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShoppingCart className="h-3 w-3" />}
            {out ? "Unavailable" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChatWidget() {
  const [state, setState] = useState<"closed" | "open" | "minimized">("closed");
  const [config, setConfig] = useState<Config | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // restore session history
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        setMessages(s.messages ?? []);
        setSessionId(s.sessionId);
        if (s.state === "minimized") setState("minimized");
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(STORE_KEY, JSON.stringify({ messages: messages.slice(-40), sessionId, state: state === "open" ? "closed" : state }));
  }, [messages, sessionId, state, hydrated]);

  useEffect(() => {
    if (state !== "closed" && !config) {
      fetch("/api/chat")
        .then((r) => r.json())
        .then(setConfig)
        .catch(() =>
          setConfig({
            welcome: "Hello! Welcome to BRIEVEWAYS HARDWARE. 👋 What are you looking for today?",
            suggestions: [],
            mode: "smart-search",
          }),
        );
    }
  }, [state, config]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, state]);

  useEffect(() => {
    if (state === "open") setTimeout(() => inputRef.current?.focus(), 50);
  }, [state]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, 1000);
      if (!content || typing) return;
      const userMsg: Msg = { id: uid(), role: "user", content };
      const next = [...messages.filter((m) => !m.error), userMsg];
      setMessages(next);
      setInput("");
      setTyping(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, messages: next.slice(-20).map((m) => ({ role: m.role, content: m.content })) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "The assistant is unavailable right now.");
        setSessionId(data.sessionId);
        setMessages((m) => [
          ...m,
          { id: uid(), role: "assistant", content: data.reply, products: data.products, links: data.links, notice: data.notice },
        ]);
      } catch (e) {
        setMessages((m) => [
          ...m,
          {
            id: uid(),
            role: "assistant",
            error: true,
            content: `${e instanceof Error ? e.message : "Something went wrong."} You can still use the search bar at the top of the page to find products.`,
          },
        ]);
      } finally {
        setTyping(false);
      }
    },
    [messages, sessionId, typing],
  );

  const clear = () => {
    setMessages([]);
    setSessionId(undefined);
    sessionStorage.removeItem(STORE_KEY);
  };

  if (state === "closed") {
    return (
      <button
        onClick={() => setState("open")}
        className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-full bg-brand py-3.5 pl-4 pr-5 text-sm font-bold text-white shadow-[0_10px_30px_-6px_rgba(242,107,29,0.6)] transition-transform hover:scale-105 hover:bg-brand-dark"
        aria-label="Open Brieveways AI Assistant"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">Ask our AI assistant</span>
      </button>
    );
  }

  if (state === "minimized") {
    return (
      <div className="fixed bottom-5 right-5 z-[60] flex items-center overflow-hidden rounded-full bg-ink text-white shadow-2xl">
        <button onClick={() => setState("open")} className="flex items-center gap-2 py-3 pl-4 pr-3 text-sm font-semibold" aria-label="Restore chat">
          <Bot className="h-5 w-5 text-brand" /> Brieveways AI Assistant
          {messages.length > 0 && <span className="rounded-full bg-brand px-1.5 text-[11px]">{messages.length}</span>}
        </button>
        <button onClick={() => setState("closed")} className="px-3 py-3 text-white/60 hover:text-white" aria-label="Close chat">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const showSuggestions = messages.length === 0 && (config?.suggestions.length ?? 0) > 0;

  return (
    <div
      role="dialog"
      aria-label="Brieveways AI Assistant"
      onKeyDown={(e) => e.key === "Escape" && setState("minimized")}
      className="fixed inset-0 z-[60] flex animate-fade-up flex-col bg-sand sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100vh-40px))] sm:w-[400px] sm:overflow-hidden sm:rounded-2xl sm:border sm:border-char/10 sm:shadow-2xl"
    >
      <div className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-brand">
          <Bot className="h-5 w-5" />
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-ink bg-emerald-400" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold uppercase leading-none">Brieveways AI Assistant</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/60">
            <Sparkles className="h-3 w-3 text-brand" />
            {config?.mode === "smart-search" ? "Smart catalogue search" : "Online · answers from our live catalogue"}
          </p>
        </div>
        <button onClick={clear} className="rounded-md p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Clear chat" title="Clear chat">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button onClick={() => setState("minimized")} className="rounded-md p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Minimize chat" title="Minimize">
          <Minus className="h-4 w-4" />
        </button>
        <button onClick={() => setState("closed")} className="rounded-md p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close chat" title="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        {/* welcome */}
        <div className="flex gap-2">
          <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink"><Bot className="h-4 w-4 text-brand" /></span>
          <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink shadow-sm">
            {config ? config.welcome : <Loader2 className="h-4 w-4 animate-spin text-steel" />}
          </div>
        </div>
        {showSuggestions && (
          <div className="flex flex-wrap gap-2 pl-9">
            {config!.suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-brand/30 bg-white px-3 py-1.5 text-left text-xs font-medium text-brand-dark hover:border-brand hover:bg-brand-light/40">
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-char px-3.5 py-2.5 text-sm text-white">{m.content}</div>
            </div>
          ) : (
            <div key={m.id} className="flex gap-2">
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink"><Bot className="h-4 w-4 text-brand" /></span>
              <div className="min-w-0 max-w-[88%] space-y-2">
                {m.notice && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-warn">{m.notice}</p>}
                <div className={`rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${m.error ? "bg-red-50 text-bad" : "bg-white text-ink"}`}>
                  <RichText text={m.content} />
                </div>
                {m.products && m.products.length > 0 && (
                  <div className="space-y-2">
                    {m.products.map((p) => (
                      <ChatProductCard key={p.id} p={p} />
                    ))}
                  </div>
                )}
                {m.links && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {m.links.map((l) => (
                      <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand">
                        {l.label} <ArrowRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {typing && (
          <div className="flex items-center gap-2" aria-label="Assistant is typing">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink"><Bot className="h-4 w-4 text-brand" /></span>
            <div className="flex gap-1 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 animate-bounce-dot rounded-full bg-steel" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        className="border-t border-char/10 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <div className="flex items-end gap-2">
          <label htmlFor="chat-input" className="sr-only">Message</label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask about products, prices, projects…"
            className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-char/15 bg-sand px-3.5 py-2.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
          />
          <button type="submit" disabled={!input.trim() || typing} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-dark disabled:opacity-40" aria-label="Send">
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-steel">Prices &amp; stock come from our live catalogue. AI can make mistakes — check product pages before ordering.</p>
      </form>
    </div>
  );
}
