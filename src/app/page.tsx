"use client";

import { useState, type FormEvent } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setInput("");
    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${response.status}).`);
      }
      if (!response.body) throw new Error("The server did not return a response stream.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...nextMessages, { role: "assistant", content: answer }]);
      }

      answer += decoder.decode();
      setMessages([...nextMessages, { role: "assistant", content: answer || "I couldn't produce a response. Try again." }]);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Something went wrong.";
      setError(message);
      setMessages(nextMessages);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">G</div>
        <div>
          <h1>Gooby</h1>
          <p>Cloud AI</p>
        </div>
        <span className="status"><i /> API connected</span>
      </header>

      <section className="chat" aria-live="polite">
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-mark">G</div>
            <h2>Hey! I'm Gooby.</h2>
            <p>My new cloud brain is ready. What are we doing today?</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <article className={`message ${message.role}`} key={index}>
              <span className="speaker">{message.role === "user" ? "You" : "Gooby"}</span>
              <p>{message.content || (busy && index === messages.length - 1 ? "Thinking…" : "")}</p>
            </article>
          ))
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <form className="composer" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor="message">Message Gooby</label>
        <textarea
          id="message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Message Gooby…"
          rows={1}
          maxLength={12000}
          disabled={busy}
        />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Send message">
          {busy ? "…" : "↑"}
        </button>
      </form>
      <footer>Gooby Cloud AI · Responses can make mistakes.</footer>
    </main>
  );
}
