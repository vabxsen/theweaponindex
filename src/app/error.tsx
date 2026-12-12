"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="px-[var(--gutter)] pt-[calc(var(--nav-h)+1rem)]">
      <div className="stage stage-grey surface-light grid min-h-[60svh] place-items-center px-6 py-16 text-center">
      <div className="max-w-md">
        <AlertTriangle className="mx-auto size-10 text-ink" aria-hidden />
        <h1 className="mt-5 display-lg text-ink">Something went wrong</h1>
        <p className="mt-3 text-ink-soft">This page failed to load. Try again; if the problem persists, return to the archive.</p>
        {error.digest && <p className="mt-2 text-xs tabular-nums text-ink-soft">Ref {error.digest}</p>}
        <div className="mt-8 flex justify-center gap-3">
          <button type="button" onClick={reset} className="pill pill-volt h-12 px-6 text-sm">
            Try again
          </button>
          <Link href="/explore" className="pill h-12 bg-ink px-6 text-sm text-white hover:bg-black">
            Open archive
          </Link>
        </div>
      </div>
      </div>
    </section>
  );
}
