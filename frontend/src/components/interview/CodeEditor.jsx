"use client";

import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="h-72 flex items-center justify-center bg-fog font-mono text-sm font-bold">
      Loading Monaco Editor...
    </div>
  ),
});

export default function CodeEditor({
  language = "javascript",
  code = "",
  onChange,
}) {
  return (
    <div className="border-2 border-ink rounded overflow-hidden bg-paper">
      <div className="md:hidden bg-pop border-b-2 border-ink px-3 py-2 text-xs font-bold">
        Coding on mobile is read-only. Switch to desktop to edit and run code.
      </div>
      <div className="h-[310px]">
        <MonacoEditor
          height="100%"
          language={language}
          value={code}
          onChange={(value) => onChange?.(value || "")}
          options={{
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 14,
            lineHeight: 22,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
          }}
        />
      </div>
    </div>
  );
}
