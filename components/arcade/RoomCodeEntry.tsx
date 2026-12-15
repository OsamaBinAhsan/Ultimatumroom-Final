"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useRoom } from "./useRoom";

/** Arcade HUD: type a 4-character room code and jump straight into that game's lobby. */
export default function RoomCodeEntry() {
  const api = useRoom("");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="code-entry" onSubmit={async (e) => {
      e.preventDefault();
      if (code.length !== 4) return;
      setBusy(true);
      const r = await api.lookup(code);
      setBusy(false);
      if (r.ok && r.slug) router.push(`/arcade/${r.slug}?room=${r.code}`);
    }}>
      <label className="kicker" htmlFor="hub-code">Got a room code?</label>
      <div className="row" style={{ gap: 8 }}>
        <input id="hub-code" className="input code-input" value={code} maxLength={4} placeholder="ABCD" autoComplete="off" spellCheck={false}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, ""))} />
        <button className="btn btn-solid" type="submit" disabled={busy || code.length !== 4}>{busy ? "Finding…" : "Join"}</button>
      </div>
      {api.error && <p className="form-error">{api.error}</p>}
    </form>
  );
}
