import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap hero-pad" style={{ minHeight: "50vh", display: "grid", alignContent: "center", gap: 16 }}>
      <p className="kicker">404 · Room not found</p>
      <h1 className="display display-xl" style={{ margin: 0 }}>Wrong door.</h1>
      <p className="dim" style={{ maxWidth: 520 }}>That page doesn&apos;t exist, or it moved. Try the arcade or the latest stories.</p>
      <div className="row" style={{ gap: 8 }}><Link className="btn btn-solid" href="/arcade">Go to the arcade</Link><Link className="btn" href="/">Home</Link></div>
    </section>
  );
}
