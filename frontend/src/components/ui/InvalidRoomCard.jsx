"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";

export default function InvalidRoomCard({
  roomId,
  message = "This meeting link or room code is invalid, cancelled, or does not exist.",
  backHref = "/dashboard",
  backLabel = "Back to Dashboard",
}) {
  return (
    <main className="min-h-screen bg-dot-grid flex items-center justify-center p-6">
      <Card className="max-w-lg w-full space-y-5 border-l-4 border-l-[#FF5A4F]">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 shrink-0 bg-[#FF5A4F] text-[#111111] border-2 border-[#111111] rounded shadow-[2px_2px_0_0_#FFD23F] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <span className="inline-block px-2 py-0.5 bg-[#FFD23F] text-[#111111] border border-[#111111] rounded font-mono text-[10px] font-bold uppercase tracking-widest">
              INVALID MEETING LINK
            </span>
            <h1 className="font-display text-2xl uppercase mt-2">
              Room Not Found
            </h1>
          </div>
        </div>

        <p className="text-sm text-mid leading-relaxed">{message}</p>

        {roomId && (
          <div className="p-3 bg-fog border-2 border-ink rounded font-mono text-xs flex items-center justify-between gap-2">
            <span className="text-mid uppercase">Entered Code:</span>
            <span className="font-bold text-[#FF5A4F] truncate">{String(roomId)}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href={backHref}>
            <Button variant="primary" arrow>
              {backLabel}
            </Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">Go Home</Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}
