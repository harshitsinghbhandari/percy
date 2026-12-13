"use client";
import Editor, { loader } from "@monaco-editor/react";
import { useSyncExternalStore } from "react";

// Self-hosted Monaco (copied to /public/monaco by postinstall): no third-party scripts on the page.
loader.config({ paths: { vs: "/monaco/vs" } });

const DARK = "(prefers-color-scheme: dark)";
function subscribeDark(cb: () => void) {
  const mq = window.matchMedia(DARK);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function CodeEditor({
  value,
  onChange,
  height = "100%",
}: {
  value: string;
  onChange: (v: string) => void;
  height?: string | number;
}) {
  const dark = useSyncExternalStore(
    subscribeDark,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
  return (
    <Editor
      height={height}
      language="cpp"
      theme={dark ? "vs-dark" : "light"}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      loading={<div className="h-full w-full animate-pulse rounded-2xl bg-muted" />}
      options={{
        fontSize: 14,
        fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        tabSize: 2,
        automaticLayout: true,
        padding: { top: 12 },
        renderLineHighlight: "line",
      }}
    />
  );
}
