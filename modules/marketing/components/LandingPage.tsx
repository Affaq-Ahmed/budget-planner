import { MarketingNav } from "./MarketingNav";
import { Hero } from "./Hero";
import { FeatureGrid } from "./FeatureGrid";
import { HowItWorks } from "./HowItWorks";
import { Highlights } from "./Highlights";
import { Faq } from "./Faq";
import { FinalCta } from "./FinalCta";
import { Footer } from "./Footer";

// Public marketing landing page, composed from section components. Server
// component — no client JS beyond the theme toggle in the nav.
export function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <MarketingNav />
      <main className="flex-1">
        <Hero />
        <FeatureGrid />
        <HowItWorks />
        <Highlights />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
