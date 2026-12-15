"use client";
import { useEffect, useRef } from "react";
import type { TouchRef } from "@/lib/types/arcade";

/**
 * Turns WASD/arrows (+ the touch stick) into a movement vector and sends it to
 * the server when it changes. `onA`/`onB` fire on button edges (Space/E or the
 * touch buttons); `b` is also reported as held.
 */
export function useMoveInput(send: (d: unknown) => void, touchRef: TouchRef, touchTick: number, opts: { onA?: () => void; holdB?: boolean; enabled?: boolean } = {}) {
  const keys = useRef(new Set<string>());
  const last = useRef("");
  const prevTouch = useRef({ a: false, b: false });
  const optsRef = useRef(opts);
  useEffect(() => { optsRef.current = opts; });

  const push = () => {
    if (optsRef.current.enabled === false) return;
    const k = keys.current;
    let mx = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    let my = (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0);
    const touch = touchRef.current;
    if (Math.abs(touch.x) > 0.2 || Math.abs(touch.y) > 0.2) { mx = touch.x; my = touch.y; }
    const use = optsRef.current.holdB ? k.has("KeyE") || touch.b : undefined;
    const sig = `${mx.toFixed(2)},${my.toFixed(2)},${use}`;
    if (sig !== last.current) { last.current = sig; send({ mx, my, use }); }
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.code === "Space" && !e.repeat) optsRef.current.onA?.();
      keys.current.add(e.code);
      push();
    };
    const up = (e: KeyboardEvent) => { keys.current.delete(e.code); push(); };
    const blur = () => { keys.current.clear(); push(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    const beat = setInterval(() => { last.current = ""; push(); }, 1000);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); clearInterval(beat); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const touch = touchRef.current;
    if (touch.a && !prevTouch.current.a) optsRef.current.onA?.();
    prevTouch.current = { a: touch.a, b: touch.b };
    push();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touchTick]);
}

/** Keeps the last two snapshots so canvases can interpolate between 20 Hz updates. */
export function useSnapBuffer<T>(snap: T) {
  const buf = useRef<{ prev: T | null; cur: T; at: number }>({ prev: null, cur: snap, at: 0 });
  useEffect(() => {
    buf.current = { prev: buf.current.cur, cur: snap, at: performance.now() };
  }, [snap]);
  return buf;
}
