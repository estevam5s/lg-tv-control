"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/client";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
  /** Mostra um spinner enquanto a ação async roda */
  action?: () => Promise<unknown> | unknown;
};

export function Button({ variant = "default", size = "md", action, onClick, className, children, disabled, ...rest }: BtnProps) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      onClick={async (e) => {
        onClick?.(e);
        if (!action) return;
        setBusy(true);
        try {
          await action();
        } finally {
          setBusy(false);
        }
      }}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "h-8 px-2.5",
        size === "md" && "h-10 px-3.5",
        size === "icon" && "h-10 w-10",
        variant === "default" && "border border-line bg-raised text-fg hover:bg-hover",
        variant === "primary" && "bg-accent text-accent-fg hover:brightness-110",
        variant === "ghost" && "text-muted hover:bg-raised hover:text-fg",
        variant === "danger" && "border border-red-900/60 bg-red-950/50 text-red-200 hover:bg-red-950",
        className,
      )}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </button>
  );
}

export function Section({ id, title, desc, actions, children, className }: { id?: string; title?: string; desc?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-20 rounded-lg border border-line bg-surface", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {desc && <p className="mt-0.5 text-xs text-muted">{desc}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-10 w-full rounded-md border border-line bg-bg px-3 text-sm text-fg outline-none placeholder:text-dim focus:border-accent/70",
        props.className,
      )}
    />
  );
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-md border border-line bg-bg px-3 py-2 text-sm text-fg outline-none placeholder:text-dim focus:border-accent/70",
        props.className,
      )}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn("h-10 w-full rounded-md border border-line bg-bg px-2.5 text-sm text-fg outline-none focus:border-accent/70", props.className)}
    />
  );
}

export function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 block text-xs font-medium text-muted">
      {children}
      {hint && <span className="ml-1 font-normal text-dim">{hint}</span>}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</div>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin text-muted", className)} />;
}
