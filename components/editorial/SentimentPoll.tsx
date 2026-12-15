"use client";
import Link from "next/link";
import { useState } from "react";
import { refreshWallet } from "@/components/layout/WalletHud";

/** Community sentiment poll with animated bars. Signed-in voters get +10 XP (once per article). */
export default function SentimentPoll({ postId, question, initial, signedIn, voted }: { postId: string; question: string; initial: { agree: number; disagree: number }; signedIn: boolean; voted: string | null }) {
  const [totals, setTotals] = useState(initial);
  const [mine, setMine] = useState(voted);
  const [msg, setMsg] = useState("");
  const total = totals.agree + totals.disagree;
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);

  async function vote(choice: "AGREE" | "DISAGREE") {
    setMsg("");
    const res = await fetch("/api/editorial/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, choice }) });
    const data = await res.json();
    if (!res.ok) { setMsg(data.error); return; }
    setTotals(data.totals); setMine(choice); setMsg(`+${data.xpAwarded} XP`);
    refreshWallet();
  }

  const show = !!mine;
  return (
    <section className="cell card-pad" aria-label="Community sentiment poll" style={{ margin: "40px 0" }}>
      <div className="row between"><span className="kicker">Community sentiment</span><span className="hud">+10 XP for voting</span></div>
      <h3 style={{ fontSize: 22, margin: "10px 0 18px", lineHeight: 1.25 }}>{question}</h3>
      {(["AGREE", "DISAGREE"] as const).map((c) => {
        const v = c === "AGREE" ? totals.agree : totals.disagree;
        return (
          <button key={c} onClick={() => vote(c)} disabled={!signedIn || show} className="poll-opt" aria-pressed={mine === c}>
            <span className="poll-fill" style={{ transform: `scaleX(${show ? pct(v) / 100 : 0})`, background: c === "AGREE" ? "var(--good)" : "var(--accent)" }} />
            <span className="poll-label">{c === "AGREE" ? "Agree" : "Disagree"}</span>
            {show && <span className="poll-pct tabnum">{pct(v)}%</span>}
          </button>
        );
      })}
      <div className="row between" style={{ marginTop: 10 }}>
        <span className="hud">{total.toLocaleString("en-US")} votes</span>
        {msg && <span className={msg.startsWith("+") ? "form-ok" : "form-error"}>{msg}</span>}
        {!signedIn && <Link href="/account?mode=signup" className="hud accent">Sign in to vote</Link>}
      </div>
    </section>
  );
}
