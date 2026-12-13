import Link from "next/link";
import { cookies } from "next/headers";
import { auth, authEnabled, enabledProviders, signIn, signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { KeyBadge } from "./key-badge";
import { Percy } from "./percy";

async function SignIn() {
  if (!authEnabled) return null;
  const session = await auth();
  if (session?.user) {
    return (
      <form
        action={async () => {
          "use server";
          // Next visitor on this browser starts fresh; the account keeps its progress.
          (await cookies()).delete("percy_sid");
          await signOut({ redirectTo: "/" });
        }}
      >
        <Button variant="ghost" type="submit" title={session.user.email ?? undefined}>
          Sign out {session.user.name?.split(" ")[0]}
        </Button>
      </form>
    );
  }
  return (
    <div className="flex items-center gap-1">
      {enabledProviders.map((p) => (
        <form
          key={p}
          action={async () => {
            "use server";
            await signIn(p);
          }}
        >
          <Button variant="ghost" type="submit">
            Sign in with {p === "github" ? "GitHub" : "Google"}
          </Button>
        </form>
      ))}
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <Percy className="size-9" />
          Percy
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium whitespace-nowrap text-muted-foreground md:flex">
          <Link className="rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground" href="/course/cs101">
            CS101
          </Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground" href="/progress">
            Progress
          </Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground" href="/upload">
            Upload a course
          </Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground" href="/about">
            How it works
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <KeyBadge />
          <SignIn />
        </div>
      </div>
    </header>
  );
}
