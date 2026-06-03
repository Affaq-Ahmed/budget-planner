import { ChevronDown } from "lucide-react";
import { SITE } from "@/lib/site";
import { FAQS } from "../data";

// FAQ accordion using native <details>/<summary> — zero JS, accessible, and
// fully crawlable. The same FAQS data feeds the FAQPage JSON-LD.
export function Faq() {
  return (
    <section id="faq" className="border-t">
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 md:py-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-muted-foreground">
            Everything you might want to know about {SITE.name}.
          </p>
        </div>

        <div className="mt-10 divide-y rounded-xl border bg-card">
          {FAQS.map((faq) => (
            <details key={faq.question} className="group px-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {faq.question}
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="pb-4 text-sm text-muted-foreground">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
