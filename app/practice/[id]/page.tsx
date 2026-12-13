import { notFound } from "next/navigation";
import { questionView } from "@/lib/data";
import { getSessionCtx } from "@/lib/session";
import { PracticeClient } from "./practice-client";

export default async function PracticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = questionView(await getSessionCtx(), id);
  if (!v) notFound();
  return <PracticeClient v={v} />;
}
