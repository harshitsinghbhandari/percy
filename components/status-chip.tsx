import { CheckCircle2, Circle, XCircle } from "lucide-react";
import type { QuestionStatus } from "@/lib/readiness";

const META = {
  passed: { icon: CheckCircle2, label: "Passed", cls: "text-pass" },
  failed: { icon: XCircle, label: "Failed", cls: "text-fail" },
  not_tried: { icon: Circle, label: "Not tried", cls: "text-muted-foreground" },
} as const;

export function StatusIcon({ status }: { status: QuestionStatus }) {
  const m = META[status];
  return <m.icon className={`size-5 shrink-0 ${m.cls}`} aria-label={m.label} />;
}

export const TYPE_LABEL = { write_function: "Write code", find_bug: "Find the bug", predict_output: "Predict output" } as const;
