import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, CheckCheck, Loader2, MessageSquareText, Send } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { SUPPORT_MESSAGE_MAX, supportMessageError } from "@/lib/support";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type SupportMessage = Tables<"support_messages">;

function messageTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SupportThread({
  messages,
  currentUserId,
  otherLabel,
  loading = false,
}: {
  messages: SupportMessage[];
  currentUserId: string;
  otherLabel: string;
  loading?: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (loading) {
    return (
      <div className="flex min-h-64 flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  if (messages.length === 0) {
    return (
      <div className="flex min-h-64 flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MessageSquareText className="size-7" />
        </span>
        <p className="mt-4 font-semibold">How can we help?</p>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Describe your problem below. Keep this page open to see the support reply.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-64 flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-5">
      {messages.map((message) => {
        const own = message.sender_id === currentUserId;
        return (
          <div key={message.id} className={cn("flex flex-col", own ? "items-end" : "items-start")}>
            <div
              className={cn(
                "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm sm:max-w-[75%]",
                own
                  ? "rounded-br-md bg-gradient-primary text-primary-foreground"
                  : "rounded-bl-md bg-surface-2 text-foreground",
              )}
            >
              {!own && <p className="mb-1 text-[11px] font-semibold text-primary">{otherLabel}</p>}
              <p className="whitespace-pre-wrap break-words leading-relaxed">{message.body}</p>
            </div>
            <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
              {messageTime(message.created_at)}
              {own &&
                (message.read_at ? (
                  <CheckCheck className="size-3.5 text-info" aria-label="Read" />
                ) : (
                  <Check className="size-3.5" aria-label="Sent" />
                ))}
            </span>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}

export function SupportComposer({
  busy,
  disabled = false,
  onSend,
  placeholder = "Write your problem or question…",
}: {
  busy: boolean;
  disabled?: boolean;
  onSend: (body: string) => Promise<void>;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const validation = supportMessageError(draft);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    await onSend(draft.trim());
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form onSubmit={submit} className="border-t border-border bg-card p-3 sm:p-4">
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Support message</span>
          <textarea
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={onKeyDown}
            maxLength={SUPPORT_MESSAGE_MAX}
            disabled={disabled || busy}
            rows={2}
            placeholder={placeholder}
            className="max-h-32 min-h-12 w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:border-primary disabled:opacity-60"
          />
        </label>
        <Button
          type="submit"
          variant="hero"
          size="icon"
          className="size-12 shrink-0 rounded-xl"
          disabled={disabled || busy || !draft.trim()}
          aria-label="Send support message"
        >
          {busy ? <Loader2 className="animate-spin" /> : <Send />}
        </Button>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>{error ?? "Enter to send · Shift + Enter for a new line"}</span>
        <span className="shrink-0 tabular-nums">{draft.length}/{SUPPORT_MESSAGE_MAX}</span>
      </div>
    </form>
  );
}
