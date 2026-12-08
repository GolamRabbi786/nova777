import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Headphones,
  Loader2,
  MessageCircle,
  MessagesSquare,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/site/AppShell";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SupportComposer, SupportThread } from "@/components/support/SupportChat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { rpcErrorMessage } from "@/lib/history";
import { useSiteSettings } from "@/lib/site-settings";
import {
  SUPPORT_WHATSAPP_NUMBER,
  SUPPORT_WHATSAPP_URL,
  normalizeSupportSubject,
  supportMessageError,
} from "@/lib/support";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: `Help Center & Live Support — ${BRAND.name}` },
      { name: "description", content: "Message customer support, chat on WhatsApp and find answers about your account, coins and games." },
      { property: "og:title", content: `Help Center & Live Support — ${BRAND.name}` },
      { property: "og:description", content: "Message customer support, chat on WhatsApp and find answers about your account, coins and games." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

const faqs = [
  ["Are the coins real money?", `No. Coins on ${BRAND.name} are virtual play credits. They are free and cannot be bought, sold or exchanged for money.`],
  ["How do I get more coins?", "Use Deposit to request free virtual coins, sign in daily on My Rewards, or redeem a promo code."],
  ["A game does not load", "Tap the reload button at the top of the game screen. If it still fails, send us the game name in support chat."],
  ["I forgot my password", "If you are still signed in, change it in Security Center. Otherwise contact customer service here or on WhatsApp."],
  ["How does Invite Friends work?", "Share your link from Invite Friends. When a friend registers with it, they count toward your tier."],
] as const;

function SupportPage() {
  const { user, ready, openAuth } = useAuth();
  const settings = useSiteSettings();
  const qc = useQueryClient();
  const whatsappUrl = settings.whatsapp_url || SUPPORT_WHATSAPP_URL;

  const conversation = useQuery({
    queryKey: ["support-conversation", user?.id],
    enabled: !!user,
    refetchInterval: 10_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_conversations")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const conversationId = conversation.data?.id;
  const messages = useQuery({
    queryKey: ["support-messages", conversationId],
    enabled: !!conversationId,
    refetchInterval: 8_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("conversation_id", conversationId!)
        .order("created_at")
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });

  const unread = messages.data?.some((message) => message.sender_id !== user?.id && !message.read_at);
  useEffect(() => {
    if (!conversationId || !unread) return;
    void supabase.rpc("mark_support_messages_read", { _conversation_id: conversationId }).then(({ error }) => {
      if (!error) void qc.invalidateQueries({ queryKey: ["support-messages", conversationId] });
    });
  }, [conversationId, unread, qc]);

  const send = useMutation({
    mutationFn: async (body: string) => {
      const validation = supportMessageError(body);
      if (validation) throw new Error(validation);
      let id = conversationId;
      if (!id) {
        const subject = normalizeSupportSubject("General support");
        const { data, error } = await supabase.rpc("get_or_create_support_conversation", { _subject: subject });
        if (error || !data) throw error ?? new Error("Could not start support chat");
        id = data;
      }
      const { error } = await supabase.rpc("send_support_message", {
        _conversation_id: id,
        _body: body,
      });
      if (error) throw error;
      return id;
    },
    onSuccess: async (id) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["support-conversation", user?.id] }),
        qc.invalidateQueries({ queryKey: ["support-messages", id] }),
      ]);
    },
    onError: (error) => toast.error(rpcErrorMessage(error)),
  });

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">We are here to help</p>
          <h1 className="mt-1 font-display text-3xl tracking-wide">Help Center</h1>
          <p className="mt-1 text-sm text-muted-foreground">Chat with us about account, coin or game problems.</p>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <span className="size-2 rounded-full bg-success" /> Support available
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition hover:border-success"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-tile-green text-primary-foreground">
            <MessageCircle className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Chat on WhatsApp</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{SUPPORT_WHATSAPP_NUMBER} · Opens WhatsApp</span>
          </span>
          <span className="text-xs font-semibold text-success">Open chat</span>
        </a>
        <Link
          to="/install"
          className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition hover:border-primary"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-gold text-background">
            <Smartphone className="size-6" />
          </span>
          <span>
            <span className="block font-semibold">Install App</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">Android and iPhone home-screen instructions.</span>
          </span>
        </Link>
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground">
            <Headphones className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Customer Service Chat</h2>
            <p className="text-xs text-muted-foreground">
              {conversation.data?.status === "closed" ? "Closed · send a message to reopen" : "Private conversation with our support team"}
            </p>
          </div>
          {conversation.data && (
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-semibold uppercase text-muted-foreground">
              {conversation.data.status}
            </span>
          )}
        </div>

        {!ready ? (
          <div className="flex h-72 items-center justify-center"><Loader2 className="size-7 animate-spin text-primary" /></div>
        ) : !user ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessagesSquare className="size-7" /></span>
            <h3 className="mt-4 text-lg font-semibold">Sign in to message support</h3>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">Your conversation stays private and remains available when you come back.</p>
            <Button variant="hero" className="mt-5" onClick={() => openAuth("login")}>Sign in to start chat</Button>
          </div>
        ) : (
          <div className="flex h-[480px] flex-col bg-background/30">
            {conversation.isError ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-muted-foreground">Support chat could not be loaded.</p>
                <Button variant="soft" onClick={() => void conversation.refetch()}>Try again</Button>
              </div>
            ) : (
              <SupportThread
                messages={messages.data ?? []}
                currentUserId={user.id}
                otherLabel={`${BRAND.name} Support`}
                loading={conversation.isLoading || (!!conversationId && messages.isLoading)}
              />
            )}
            <SupportComposer busy={send.isPending} disabled={conversation.isError} onSend={async (body) => { await send.mutateAsync(body); }} />
          </div>
        )}
      </section>

      <div className="mt-8">
        <h2 className="font-display text-2xl tracking-wide">Frequently asked questions</h2>
        <Accordion type="single" collapsible className="mt-3 rounded-2xl border border-border bg-card px-4 shadow-card">
          {faqs.map(([question, answer]) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger>{question}</AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </AppShell>
  );
}
