import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="cols">
          <div>
            <div className="brand" style={{ marginBottom: 12 }}><span className="brand-mark">UR</span>UltimatumRoom</div>
            <p style={{ maxWidth: 360, margin: 0 }}>Instant browser games with a weekly coin tournament, plus reviews, recipes, style and culture writing that gets to the point.</p>
            <p className="mono" style={{ marginTop: 16 }}>Boards close Sunday 23:59:59 UTC</p>
          </div>
          <div>
            <div className="mono" style={{ marginBottom: 8 }}>Play</div>
            <Link href="/arcade">Arcade</Link>
            <Link href="/leaderboards">Leaderboards</Link>
            <Link href="/shop">Shop</Link>
          </div>
          <div>
            <div className="mono" style={{ marginBottom: 8 }}>Read</div>
            <Link href="/reviews">Reviews</Link>
            <Link href="/fashion">Style Lab</Link>
            <Link href="/recipes">Recipes</Link>
            <Link href="/news">News</Link>
            <Link href="/blogs">Blogs</Link>
          </div>
          <div>
            <div className="mono" style={{ marginBottom: 8 }}>Company</div>
            <Link href="/about">About & standards</Link>
            <Link href="/press">Press & media kit</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
        <hr className="rule" style={{ margin: "32px 0 16px", borderColor: "rgba(255,255,255,0.08)" }} />
        <div className="row between mono">
          <span>© {new Date().getUTCFullYear()} UltimatumRoom</span>
          <span>Some links earn us a commission. See our <Link href="/terms#affiliates" style={{ display: "inline" }}>disclosure</Link>.</span>
        </div>
      </div>
    </footer>
  );
}
