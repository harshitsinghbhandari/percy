import { KeyForm } from "./key-form";

const REASONS: Record<string, string> = {
  used_up:
    "You've used your free AI questions. Add your own key to keep getting feedback and explanations. Running and submitting code stays free.",
  daily_cap: "Percy's free AI is out for today. It resets at midnight IST. Add your own key to keep going now.",
  no_key: "Free AI isn't switched on for this server. Add your own key to use AI help.",
};

export default async function KeyPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight">Bring your own key</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Your key stays in this browser. Percy calls the AI provider straight from this page, so the key never reaches our server.
      </p>
      {reason && REASONS[reason] && (
        <div className="mt-6 rounded-2xl bg-tested-soft p-4 font-medium" data-testid="byok-reason">
          {REASONS[reason]}
        </div>
      )}
      <KeyForm />
      <p className="mt-8 text-sm text-muted-foreground">
        OpenAI blocks calls from browsers, so GPT models are available through OpenRouter. Uploading your own course always uses your own
        key.
      </p>
    </div>
  );
}
