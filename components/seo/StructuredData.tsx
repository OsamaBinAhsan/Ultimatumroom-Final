import { siteUrl } from "@/lib/site";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Props {
  type: "Recipe" | "Review" | "Article" | "NewsArticle" | "VideoGame";
  data: Record<string, any>;
}

const iso = (mins: number) => `PT${Math.max(0, Math.round(mins))}M`;

/** Schema.org JSON-LD (doc §9.2). Output is escaped so post content can't break out of the script tag. */
export default function StructuredData({ type, data }: Props) {
  const org = { "@type": "Organization", name: "UltimatumRoom", url: siteUrl() };
  const author = { "@type": "Person", name: data.authorName || "UltimatumRoom Editorial" };
  let schema: Record<string, any>;

  if (type === "Recipe") {
    schema = {
      "@context": "https://schema.org", "@type": "Recipe", name: data.title, description: data.description,
      author, datePublished: data.publishedAt, image: data.image ? [data.image] : undefined,
      prepTime: iso(data.prepMinutes), cookTime: iso(data.cookMinutes), totalTime: iso(data.prepMinutes + data.cookMinutes),
      recipeYield: `${data.servings} servings`, recipeCategory: data.mealType,
      nutrition: { "@type": "NutritionInformation", calories: `${data.calories} calories`,
        proteinContent: data.nutrition ? `${data.nutrition.protein} g` : undefined,
        carbohydrateContent: data.nutrition ? `${data.nutrition.carbs} g` : undefined,
        fatContent: data.nutrition ? `${data.nutrition.fat} g` : undefined },
      recipeIngredient: data.ingredients,
      recipeInstructions: (data.steps || []).map((text: string, i: number) => ({ "@type": "HowToStep", position: i + 1, text })),
    };
  } else if (type === "Review") {
    schema = {
      "@context": "https://schema.org", "@type": "Review", name: data.title,
      itemReviewed: { "@type": "Product", name: data.productName, category: data.category },
      reviewRating: { "@type": "Rating", ratingValue: data.ratingValue, bestRating: "5", worstRating: "1" },
      reviewBody: data.verdict, positiveNotes: data.pros?.length ? { "@type": "ItemList", itemListElement: data.pros.map((p: string, i: number) => ({ "@type": "ListItem", position: i + 1, name: p })) } : undefined,
      negativeNotes: data.cons?.length ? { "@type": "ItemList", itemListElement: data.cons.map((p: string, i: number) => ({ "@type": "ListItem", position: i + 1, name: p })) } : undefined,
      author, publisher: org, datePublished: data.publishedAt,
    };
  } else if (type === "VideoGame") {
    schema = {
      "@context": "https://schema.org", "@type": "VideoGame", name: data.title, description: data.description, url: data.url,
      applicationCategory: "Game", operatingSystem: "Web Browser (HTML5 Canvas / WebGL)",
      playMode: data.playMode, numberOfPlayers: { "@type": "QuantitativeValue", minValue: data.minPlayers, maxValue: data.maxPlayers },
      genre: data.genre, gamePlatform: "Web browser", publisher: org, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    };
  } else {
    schema = {
      "@context": "https://schema.org", "@type": type, headline: data.title, description: data.description,
      datePublished: data.publishedAt, dateModified: data.updatedAt, author, publisher: org,
      mainEntityOfPage: data.url, image: data.image ? [data.image] : undefined,
    };
  }
  const json = JSON.stringify(schema).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
