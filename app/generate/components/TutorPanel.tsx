"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Send } from "lucide-react";

export default function TutorPanel({
  generationId,
  title,
  fiche,
  summary,
}: {
  generationId?: string;
  title: string;
  fiche: string;
  summary: string;
}) {
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", content: userMsg }]);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generation_id: generationId,
          message: userMsg,
          title,
          fiche,
          summary,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Erreur");
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply || "…" },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="rounded-2xl border bg-surface flex flex-col min-h-[320px]"
      style={{ borderColor: "var(--c-border)" }}
    >
      <div
        className="px-4 py-3 border-b flex items-center gap-2"
        style={{ borderColor: "var(--c-border)" }}
      >
        <MessageCircle className="w-4 h-4" style={{ color: "var(--c-primary)" }} />
        <span className="text-sm font-semibold text-app">Professeur fantôme</span>
        <span className="text-xs text-muted ml-auto">Répond sur ton cours uniquement</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[280px]">
        {messages.length === 0 && (
          <p className="text-sm text-muted text-center py-8">
            Pose une question sur ce cours : « Explique la partie X », « Quel piège
            à l&apos;oral ? »…
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`text-sm rounded-xl px-3 py-2 max-w-[90%] ${
              m.role === "user" ? "ml-auto" : ""
            }`}
            style={{
              backgroundColor:
                m.role === "user"
                  ? "var(--c-primary-soft)"
                  : "var(--c-surface-2)",
              color: "var(--c-text)",
            }}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted">
            <Loader2 className="w-3 h-3 animate-spin" /> Réflexion…
          </div>
        )}
      </div>
      {error && (
        <p className="px-4 text-xs text-red-600">{error}</p>
      )}
      <div
        className="p-3 border-t flex gap-2"
        style={{ borderColor: "var(--c-border)" }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Ta question…"
          className="flex-1 rounded-full border px-4 py-2 text-sm bg-surface-2 text-app"
          style={{ borderColor: "var(--c-border)" }}
        />
        <button
          type="button"
          onClick={send}
          disabled={loading}
          className="rounded-full bg-gradient-primary p-2.5 text-white disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
