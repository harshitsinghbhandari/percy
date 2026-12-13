import Link from "next/link";
import { Percy } from "@/components/percy";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
      <Percy mood="sad" className="size-36" />
      <h1 className="mt-6 text-3xl font-bold">Percy couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted-foreground">It may belong to a course uploaded in another browser.</p>
      <Link href="/" className={buttonVariants({ size: "lg", className: "mt-6" })}>
        Back home
      </Link>
    </div>
  );
}
