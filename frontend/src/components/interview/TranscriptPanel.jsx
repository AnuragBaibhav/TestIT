"use client";

import { useState } from "react";
import Chip from "@/components/ui/Chip";

export default function TranscriptPanel({ entries = [], partialText = "" }) {
  const [enlarged, setEnlarged] = useState(false);
  return (
    <div className="bg-paper border-2 border-ink rounded shadow-hard flex flex-col h-full">
      <div className="px-4 py-3 border-b-2 border-ink flex items-center justify-between bg-fog">
        <h2 className="font-display text-sm uppercase">Live transcript</h2>
        <button
          type="button"
          onClick={() => setEnlarged((value) => !value)}
          className="px-2 py-0.5 text-xs font-bold bg-paper border-2 border-ink rounded"
        >
          {enlarged ? "100%" : "120%"}
        </button>
      </div>
      <div
        className={`p-4 space-y-3 overflow-y-auto flex-1 max-h-[420px] ${enlarged ? "text-[19px] leading-7" : "text-sm"}`}
      >
        {entries.map((item) => {
          const isAi = item.speaker === "ai";
          return (
            <div
              key={item.id}
              className={`p-3 rounded border-2 border-ink ${isAi ? "bg-paper mr-4" : "bg-pop ml-4 shadow-hard-sm"}`}
            >
              <div className="flex items-center justify-between mb-1">
                <Chip variant={isAi ? "ai" : "default"}>
                  {isAi ? item.agent || "AI" : "YOU"}
                </Chip>
                <span className="font-mono text-xs text-mid">
                  {item.timestamp}
                </span>
              </div>
              <p className="font-medium text-ink">{item.text}</p>
            </div>
          );
        })}
        {partialText && (
          <div className="p-3 rounded border-2 border-dashed border-ink bg-fog ml-4">
            <span className="text-xs font-bold uppercase">
              YOU (recognizing...)
            </span>
            <p className="text-ink italic">{partialText}</p>
          </div>
        )}
      </div>
    </div>
  );
}
