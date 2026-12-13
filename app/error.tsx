"use client";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { Percy } from "@/components/percy";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
      <Percy mood="sad" className="size-36" />
      <h1 className="mt-6 text-3xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">It&apos;s been reported. Try again.</p>
      <Button size="lg" className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
