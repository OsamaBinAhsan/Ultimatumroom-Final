"use client";
import { useState } from "react";
import PasswordBuddy from "./PasswordBuddy";
import { useRouter } from "next/navigation";

export default function AuthForms({ initialMode, isGuest }: { initialMode: "login" | "signup"; isGuest: boolean }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ username: "", email: "", password: "", login: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "signup" ? { username: f.username, email: f.email, password: f.password } : { login: f.login, password: f.password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setErr(data.error); return; }
    router.replace("/account");
    router.refresh();
  }

  return (
    <div className="cell card-pad" style={{ maxWidth: 460 }}>
      <div className="row" role="tablist" style={{ marginBottom: 20 }}>
        <button role="tab" className="pill" aria-selected={mode === "signup"} onClick={() => setMode("signup")}>Create account</button>
        <button role="tab" className="pill" aria-selected={mode === "login"} onClick={() => setMode("login")}>Sign in</button>
      </div>
      {isGuest && mode === "signup" && <p className="form-ok" style={{ marginTop: 0 }}>Your guest coins, XP and scores will move to the new account.</p>}
      {isGuest && mode === "login" && <p className="dim" style={{ marginTop: 0, fontSize: 14 }}>Signing in to another account leaves this guest session&apos;s progress behind.</p>}
      <form onSubmit={submit}>
        {mode === "signup" ? (
          <>
            <div className="field"><label className="label" htmlFor="u">Username</label><input id="u" className="input" value={f.username} onChange={set("username")} required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoComplete="username" /></div>
            <div className="field"><label className="label" htmlFor="e">Email</label><input id="e" className="input" type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></div>
          </>
        ) : (
          <div className="field"><label className="label" htmlFor="l">Email or username</label><input id="l" className="input" value={f.login} onChange={set("login")} required autoComplete="username" /></div>
        )}
        <div className="field"><label className="label" htmlFor="p">Password</label><input id="p" className="input" type="password" value={f.password} onChange={set("password")} required minLength={mode === "signup" ? 10 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          {mode === "signup" && <><span className="hud" style={{ textTransform: "none", letterSpacing: 0 }}>At least 10 characters.</span><PasswordBuddy password={f.password} /></>}</div>
        {err && <p className="form-error">{err}</p>}
        <button className="btn btn-solid" style={{ marginTop: 18, width: "100%", justifyContent: "center" }} disabled={busy}>{busy ? "Working…" : mode === "signup" ? "Create account" : "Sign in"}</button>
        {mode === "signup" && <p className="hud" style={{ textTransform: "none", letterSpacing: 0, marginTop: 12 }}>By joining you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</p>}
      </form>
    </div>
  );
}
