import { ViewTransition } from "react";
import Ambient, { type AmbientKind } from "@/components/fx/Ambient";

const AMBIENT: Record<string, AmbientKind | undefined> = {
  core: "core", arcade: "arcade", shop: "shop", reviews: "reviews", recipes: "recipes", news: "news", blogs: "blogs", fashion: "fashion",
};

/** Sets a section's palette and mood, draws its animated backdrop and crossfades between pages. */
export default function ThemeScope({ theme, children }: { theme: string; children: React.ReactNode }) {
  const kind = AMBIENT[theme];
  return (
    <ViewTransition>
      <div className="theme-scope" data-theme={theme}>
        {kind && <Ambient kind={kind} />}
        {children}
      </div>
    </ViewTransition>
  );
}
