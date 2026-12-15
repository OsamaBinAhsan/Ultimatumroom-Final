import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";
import ContactForm from "@/components/trust/ContactForm";

export const metadata: Metadata = { title: "Contact", description: "Advertising, sponsorship, partnerships, press and reader feedback." };

export default function Contact() {
  return (
    <ThemeScope theme="core">
      <div className="wrap asym" style={{ margin: "48px auto 80px", padding: 0 }}>
        <div className="hero-pad">
          <p className="kicker">Contact</p>
          <h1 className="display display-l" style={{ margin: "14px 0" }}>Talk to the room.</h1>
          <p className="dim" style={{ fontSize: 18 }}>Brands: sponsor a game, fund a weekly prize pool, or supply voucher codes for the shop. Readers: corrections and tips are always welcome.</p>
          <p className="hud" style={{ marginTop: 24 }}>Typical reply · 2 working days</p>
        </div>
        <div className="hero-pad"><ContactForm /></div>
      </div>
    </ThemeScope>
  );
}
