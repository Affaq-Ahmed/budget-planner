import { SITE, AUTHOR, absoluteUrl } from "@/lib/site";
import { FAQS, FEATURES } from "./data";

// Builds the JSON-LD @graph for the landing page (GEO + rich results). Derived
// entirely from SITE/AUTHOR/FAQS so the structured data never drifts from the
// visible copy. Linked by @id so engines resolve Person ⇄ app ⇄ site.
export function buildStructuredData() {
  const personId = `${SITE.url}/#affaq-ahmed`;
  const siteId = `${SITE.url}/#website`;
  const appId = `${SITE.url}/#app`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: AUTHOR.name,
        url: AUTHOR.url,
        jobTitle: "Full-stack Developer",
        sameAs: SITE.sameAs,
      },
      {
        "@type": "WebSite",
        "@id": siteId,
        url: SITE.url,
        name: SITE.name,
        description: SITE.description,
        publisher: { "@id": personId },
        inLanguage: "en",
      },
      {
        "@type": ["SoftwareApplication", "WebApplication"],
        "@id": appId,
        name: SITE.name,
        alternateName: `${SITE.name} ${SITE.tagline}`,
        url: SITE.url,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web, Android, iOS",
        description: SITE.description,
        author: { "@id": personId },
        publisher: { "@id": personId },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: FEATURES.map((f) => f.title),
        isAccessibleForFree: true,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE.url}/#faq`,
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
    // Keep a resolvable canonical reference for crawlers.
    url: absoluteUrl("/"),
  };
}
