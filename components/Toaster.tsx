"use client";

import { useEffect, useState } from "react";

type Toast = { id: number; message: string };

let pushExternal: ((m: string) => void) | null = null;

/** Imperative API — call from anywhere on the client. */
export function showToast(message: string) {
  if (pushExternal) pushExternal(message);
}

export default function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    pushExternal = (message: string) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message }]);
      setTimeout(() => {
        setToasts((t) => t.filter((x) => x.id !== id));
      }, 2400);
    };
    return () => {
      pushExternal = null;
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-8 left-1/2 z-[200] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-full border border-accent/40 bg-ink-800 px-5 py-2.5 text-sm font-medium text-ink-50 card-elev"
          style={{
            animation:
              "toastIn 280ms cubic-bezier(0.22, 1, 0.36, 1), toastOut 240ms cubic-bezier(0.4, 0, 1, 1) 2160ms forwards",
          }}
        >
          <span className="mr-2 inline-block h-1.5 w-1.5 -translate-y-[2px] rounded-full bg-accent align-middle" />
          {t.message}
        </div>
      ))}
    </div>
  );
}
