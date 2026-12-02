import HomePage from "@/components/HomePage";
import JsonLd from "@/components/JsonLd";
import {
  getAwards,
  getBlog,
  getHome,
  getStrapiImageUrl,
  getTestimonials,
} from "@/lib/strapiPage";
import { buildAwardCaption } from "@/lib/awards";
import {
  buildHomeBannerData,
  buildSections,
  mapBlogCard,
} from "@/lib/homeSections";
import {
  ORGANIZATION_SCHEMA,
  LOCAL_BUSINESS_SCHEMA,
  buildFaqSchema,
} from "@/lib/schema";
import { HOME_FAQS } from "@/lib/faqs";

export const metadata = {
  alternates: {
    canonical: "https://www.webmaffia.com/",
  },
};

// The homepage awards grid shows the first awards from the Strapi Awards entry
// (the same cards the /awards page lists), so the two never drift apart.
// The section heading / button still come from the homepage CMS section.
const MAX_HOME_AWARDS = 8;

function buildHomeAwardCards(rawAwards) {
  // The Strapi list repeats an award once per year / rank (e.g. several "Abby
  // Awards"), so keep only the first card of each award name here.
  const seen = new Set();
  return (rawAwards?.card ?? [])
    .filter((card) => {
      if (!card?.image?.url) return false;
      const key = (card.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (key && seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_HOME_AWARDS)
    .map((card, index) => {
      const name = card.name?.trim() || "";
      return {
        id: card.id ?? index,
        label: name,
        // "year · rank" / award name / description, shown on hover.
        details: buildAwardCaption({ name, details: card.details }),
        image: {
          url: getStrapiImageUrl(card.image),
          alt: name || card.image.alternativeText || "",
          width: card.image.width || 150,
          height: card.image.height || 130,
        },
        scale: null,
      };
    });
}

export default async function Home() {
  const [testimonials, home, blogs, awards] = await Promise.all([
    getTestimonials(),
    getHome(),
    getBlog(),
    getAwards(),
  ]);
  const bannerData = buildHomeBannerData(home?.banner);
  const awardCards = buildHomeAwardCards(awards);
  // Swap in the /awards cards; keep the homepage's own cards if that list is empty.
  const sections = buildSections(home?.sections).map((section) =>
    section.type === "trophies" && awardCards.length
      ? { ...section, cards: awardCards }
      : section
  );
  // getBlog() is already sorted newest-first.
  const latestBlogs = blogs.slice(0, 3).map(mapBlogCard);

  return (
    <>
      <JsonLd data={ORGANIZATION_SCHEMA} />
      <JsonLd data={LOCAL_BUSINESS_SCHEMA} />
      <JsonLd data={buildFaqSchema(HOME_FAQS.items)} />
      <HomePage
        bannerData={bannerData}
        sections={sections}
        testimonials={testimonials}
        blogs={latestBlogs}
      />
    </>
  );
}
