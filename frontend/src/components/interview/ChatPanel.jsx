"use client";

import { useState, useRef, useEffect } from "react";
import Button from "@/components/ui/Button";

export default function ChatPanel({
  messages = [],
  onSend,
  currentUser = "candidate",
  disabled = false,
}) {
  const [text, setText] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!text.trim() || disabled) return;
    onSend?.(text.trim());
    setText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-paper overflow-hidden">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.length === 0 ? (
          <p className="text-mid text-sm text-center py-4">
            Send a message to chat in real time during the call.
          </p>
        ) : (
          messages.map((msg, i) => {
            const isSystem = msg.sender === "system";
            const isSelf = msg.sender === currentUser;
            if (isSystem) {
              return (
                <div key={msg.id || i} className="text-center text-xs font-bold text-mid py-1">
                  {msg.text}
                </div>
              );
            }
            return (
              <div
                key={msg.id || i}
                className={`flex ${isSelf ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-lg border-2 border-ink text-sm ${
                    isSelf ? "bg-pop shadow-hard-sm" : "bg-fog"
                  }`}
                >
                  <p className="font-bold text-[11px] uppercase mb-0.5 text-mid">
                    {msg.senderName || msg.sender}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  {msg.time && <p className="text-[10px] text-mid mt-1">{msg.time}</p>}
                </div>
              </div>
            );
          })
        )}
      </div>
      <div className="p-2 border-t-2 border-ink bg-fog flex gap-2 shrink-0">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message in call..."
          className="flex-1 h-9 px-3 text-sm bg-paper border-2 border-ink rounded"
          disabled={disabled}
        />
        <Button size="sm" onClick={handleSend} disabled={!text.trim() || disabled}>
          Send
        </Button>
      </div>
    </div>
  );
}
