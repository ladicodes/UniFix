import { Mic } from "lucide-react";
import { cn } from "@/lib/format";

const WAVE = [5, 9, 14, 8, 17, 20, 12, 7, 15, 19, 10, 6, 13, 18, 11, 16, 8, 5, 12, 9, 14, 6];

export function VoiceNote({ own, length }: { own: boolean; length: string }) {
  return (
    <div className={cn("flex w-[min(18rem,82%)] items-center gap-2.5 rounded-2xl px-3.5 py-3", own ? "self-end rounded-br-md bg-brand text-white" : "self-start rounded-bl-md bg-white")}>
      <Mic aria-hidden className="size-4 shrink-0" />
      <svg aria-hidden viewBox="0 0 110 22" className="h-5 min-w-0 flex-1">
        {WAVE.map((h, i) => (
          <rect key={i} x={i * 5} y={11 - h / 2} width="2.500" height={h} rx="1.250" fill="currentColor" />
        ))}
      </svg>
      <span className="text-sm tabular-nums">
        <span className="sr-only">Voice note, </span>
        {length}
      </span>
    </div>
  );
}
