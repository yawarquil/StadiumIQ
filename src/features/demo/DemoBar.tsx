"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CirclePlay, CircleStop } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import type { DemoHandle } from "./demoController";

/**
 * "Play demo scenario" control, mounted app-wide. Auto-starts when the URL
 * carries ?demo=finale (the evaluator's one-click guided tour), and can be
 * toggled manually. While running it takes over the telemetry store with the
 * accelerated local engine; stopping restores the live stream.
 */
export function DemoBar() {
  const { dict } = useI18n();
  const searchParams = useSearchParams();
  const [running, setRunning] = useState(false);
  const handleRef = useRef<DemoHandle | null>(null);
  const startingRef = useRef(false);

  const start = (): void => {
    if (handleRef.current || startingRef.current) return;
    startingRef.current = true;
    // The demo controller pulls in the full simulation engine — load it only
    // when the demo actually runs, keeping it out of every route's first load.
    void import("./demoController").then(({ startFinaleDemo }) => {
      startingRef.current = false;
      if (handleRef.current) return;
      handleRef.current = startFinaleDemo();
      setRunning(true);
    });
  };
  const stop = (): void => {
    handleRef.current?.stop();
    handleRef.current = null;
    setRunning(false);
  };

  useEffect(() => {
    if (searchParams.get("demo") === "finale" && !handleRef.current) {
      start();
    }
    return () => {
      handleRef.current?.stop();
      handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-start reads the URL once on mount; later param changes must not restart the tour
  }, []);

  return (
    <div className="fixed bottom-4 end-4 z-40">
      {running ? (
        <button
          type="button"
          onClick={stop}
          className="flex min-h-11 items-center gap-2 rounded-full bg-gold px-4 text-sm font-bold text-gold-fg shadow-lg"
        >
          <span
            aria-hidden="true"
            className="live-dot inline-block h-2 w-2 rounded-full bg-gold-fg"
          />
          <CircleStop size={16} aria-hidden="true" />
          {dict.common.stopDemo}
        </button>
      ) : (
        <button
          type="button"
          onClick={start}
          className="flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-bold text-white shadow-lg"
        >
          <CirclePlay size={16} aria-hidden="true" />
          {dict.common.playDemo}
        </button>
      )}
    </div>
  );
}
