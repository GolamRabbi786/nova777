import { Link } from "@tanstack/react-router";
import { ArrowUp, Headphones, MessageCircle, Send } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings";

export function FloatingContacts() {
  const s = useSiteSettings();
  const buttons = [
    { icon: MessageCircle, label: "WhatsApp", cls: "bg-success", href: s.whatsapp_url },
    { icon: Send, label: "Telegram", cls: "bg-info", href: s.telegram_url },
    { icon: Headphones, label: "Customer service", cls: "bg-gradient-primary", href: null },
  ];
  const cls =
    "flex size-11 items-center justify-center rounded-full text-primary-foreground shadow-card";
  return (
    <div className="fixed bottom-24 right-3 z-30 flex flex-col gap-2 lg:bottom-6">
      {buttons.map((b) =>
        b.href ? (
          <a
            key={b.label}
            href={b.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={b.label}
            className={`${cls} ${b.cls}`}
          >
            <b.icon className="size-5" />
          </a>
        ) : (
          <Link key={b.label} to="/support" aria-label={b.label} className={`${cls} ${b.cls}`}>
            <b.icon className="size-5" />
          </Link>
        ),
      )}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-primary shadow-card"
      >
        <ArrowUp className="size-5" />
      </button>
    </div>
  );
}
