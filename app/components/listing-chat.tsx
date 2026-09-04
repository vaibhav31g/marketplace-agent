"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useMemo, useState } from "react";
import type { AnalyzedListing } from "@/lib/scraper/types";

interface ListingChatProps { listings: AnalyzedListing[]; }

function renderText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((chunk, index) =>
    chunk.startsWith("**") && chunk.endsWith("**")
      ? <strong key={index}>{chunk.slice(2, -2)}</strong>
      : <span key={index}>{chunk}</span>
  );
}

function SendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="m5 12 14-7-4.5 14-3-5.5L5 12Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="m11.5 13.5 3.5-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ListingChat({ listings }: ListingChatProps) {
  const [input, setInput] = useState("");
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);
  const { messages, sendMessage, status, error } = useChat({ transport });
  const isLoading = status === "submitted" || status === "streaming";

  function ask(text: string) {
    if (!text.trim() || isLoading) return;
    sendMessage({ text: text.trim() }, { body: { listings } });
    setInput("");
  }

  return (
    <section className="listing-chat" aria-label="Chat about these listings">
      {messages.length === 0 && (
        <div className="followup-prompts">
          <p>Ask about the shortlist</p>
          <div>
            <button type="button" onClick={() => ask("Which one is the best overall value?")}>Best overall value?</button>
            <button type="button" onClick={() => ask("What should I ask the seller before buying?")}>Questions for the seller?</button>
            <button type="button" onClick={() => ask("Compare the top two picks for me.")}>Compare the top two</button>
          </div>
        </div>
      )}
      <div className="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`chat-message chat-message--${message.role}`}>
            <span>{message.role === "user" ? "You" : "Scout"}</span>
            <p>{message.parts.map((part, index) => part.type === "text" ? <span key={`${message.id}-${index}`}>{renderText(part.text)}</span> : null)}</p>
          </div>
        ))}
        {isLoading && <p className="thinking"><span /><span /><span /> Scout is thinking</p>}
        {error && <p className="chat-error">{error.message}</p>}
      </div>
      <form className="followup-composer" onSubmit={(event) => { event.preventDefault(); ask(input); }}>
        <label className="sr-only" htmlFor="followup">Ask about these listings</label>
        <input id="followup" value={input} placeholder="Ask a follow-up about these picks…" onChange={(event) => setInput(event.target.value)} disabled={isLoading} />
        <button type="submit" disabled={!input.trim() || isLoading} aria-label="Send message"><SendIcon /></button>
      </form>
      <p className="chat-disclaimer">AI can miss details. Confirm condition and payment terms with the seller.</p>
    </section>
  );
}
