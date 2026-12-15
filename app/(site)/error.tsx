"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="wrap hero-pad" style={{ minHeight: "50vh", display: "grid", alignContent: "center", gap: 16 }}>
      <p className="kicker">Something broke</p>
      <h1 className="display display-l" style={{ margin: 0 }}>We hit a snag loading this page.</h1>
      <p className="dim">It&apos;s been logged. Try again in a moment.</p>
      <div><button className="btn btn-solid" onClick={reset}>Try again</button></div>
    </section>
  );
}
