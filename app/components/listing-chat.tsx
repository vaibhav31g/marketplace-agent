"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useMemo, useState } from "react";
import type { AnalyzedListing } from "@/lib/scraper/types";

interface ListingChatProps {
  listings: AnalyzedListing[];
}

export function ListingChat({ listings }: ListingChatProps) {
  const [input, setInput] = useState("");
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    []
  );

  const { messages, sendMessage, status, error } = useChat({ transport });
  const isLoading = status === "submitted" || status === "streaming";

  return (
    <section className="flex h-full min-h-[28rem] flex-col rounded-[28px] border border-ink/10 bg-ticket p-4 shadow-[0_18px_40px_rgba(28,25,21,0.08)]">
      <h2 className="font-display text-xl">Why these win</h2>
      <p className="mt-1 text-sm text-mute">
        {listings.length
          ? "Ask a follow-up about the shortlist."
          : "Find deals first, then chat about the winners."}
      </p>
      <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {error && (
          <p className="rounded-2xl bg-warn/10 px-3 py-2 text-sm text-warn">
            {error.message}
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? "ml-8 rounded-2xl bg-ink px-3 py-2 text-sm text-ticket"
                : "mr-8 rounded-2xl bg-white/70 px-3 py-2 text-sm"
            }
          >
            {message.parts.map((part, index) =>
              part.type === "text" ? (
                <span key={`${message.id}-${index}`}>{part.text}</span>
              ) : null
            )}
          </div>
        ))}
        {isLoading && <p className="text-sm text-mute">Thinking…</p>}
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const text = input.trim();
          if (!text || isLoading) return;
          sendMessage({ text }, { body: { listings } });
          setInput("");
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-2xl border border-ink/10 bg-white/70 px-3 py-2 text-sm outline-none ring-sticker/40 focus:ring-2"
          value={input}
          placeholder="Why is pick 1 better than pick 2?"
          onChange={(event) => setInput(event.target.value)}
          disabled={isLoading}
        />
        <button
          className="rounded-2xl bg-stamp px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          type="submit"
          disabled={isLoading}
        >
          Send
        </button>
      </form>
    </section>
  );
}
