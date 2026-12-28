"use client";

import { useEffect, useRef } from "react";

export function FormFeedback({ error, pending = false }: { error?: string | null; pending?: boolean }) {
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error && !pending) message.current?.focus();
  }, [error, pending]);
  if (!error || pending) return null;
  return <p ref={message} role="alert" tabIndex={-1} className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-red-700 outline-offset-2 dark:text-red-300">{error}</p>;
}
