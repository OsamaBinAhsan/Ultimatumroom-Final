"use client";
import { useEffect, useState } from "react";

/** Shows a UTC timestamp and, after hydration, the reader's local time. */
export default function LocalTime({ iso }: { iso: string }) {
  const [local, setLocal] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setLocal(new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })), 0);
    return () => clearTimeout(t);
  }, [iso]);
  return (
    <span className="row" style={{ gap: 8 }}>
      <time dateTime={iso}>{iso.replace("T", " ").slice(0, 16)} UTC</time>
      {local && <span className="dim">· {local} your time</span>}
    </span>
  );
}
