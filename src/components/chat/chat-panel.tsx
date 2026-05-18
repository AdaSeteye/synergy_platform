"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Bot, User } from "lucide-react";

type Message = { id: string; role: string; content: string; createdAt: string };

export function ChatPanel({
  conversationId: initialId,
}: {
  conversationId?: string;
}) {
  const [conversationId, setConversationId] = useState(initialId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) return;
    fetch(`/api/chat?conversationId=${conversationId}`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages ?? []));
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setLoading(true);

    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId }),
      });
      const data = await res.json();
      if (data.conversationId) setConversationId(data.conversationId);
      if (data.messages) setMessages(data.messages);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass flex h-[calc(100vh-220px)] min-h-[480px] flex-col rounded-xl">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center text-steel-500">
            <Bot className="mb-3 h-10 w-10 text-accent-500/50" />
            <p className="text-sm">Ask about products, quotes, orders, or custom tankers.</p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                msg.role === "user"
                  ? "bg-accent-500/20 text-accent-400"
                  : "bg-steel-700 text-steel-300"
              }`}
            >
              {msg.role === "user" ? (
                <User className="h-4 w-4" />
              ) : (
                <Bot className="h-4 w-4" />
              )}
            </div>
            <div
              className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-accent-500/15 text-steel-100"
                  : "bg-steel-800/80 text-steel-200"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-steel-700/60 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message…"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-primary shrink-0 px-4"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-2 text-xs text-steel-500">
          Also available via WhatsApp & Telegram (configure in .env)
        </p>
      </div>
    </div>
  );
}
