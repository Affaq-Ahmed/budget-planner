import Link from "next/link";
// This lucide build ships no brand glyphs, so use neutral icons for the
// social links (labels carry the meaning for a11y).
import { Code2, Contact, Globe } from "lucide-react";
import { SITE, AUTHOR } from "@/lib/site";
import { Wordmark } from "./Wordmark";

// Footer carries the visible "Affaq Ahmed" imprint + outbound identity links
// (mirrored by the Person `sameAs` structured data) for the personal brand.
export function Footer() {
  const socials = [
    { href: AUTHOR.url, label: "Portfolio", icon: Globe },
    { href: AUTHOR.github, label: "GitHub", icon: Code2 },
    AUTHOR.linkedin
      ? { href: AUTHOR.linkedin, label: "LinkedIn", icon: Contact }
      : null,
  ].filter(Boolean) as { href: string; label: string; icon: typeof Globe }[];

  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Wordmark />
          <p className="mt-3 text-sm text-muted-foreground">
            {SITE.name} — a free, offline-first {SITE.tagline.toLowerCase()} for
            tracking income, expenses, savings, and debts.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:gap-12">
          <nav aria-label="Product" className="flex flex-col gap-2 text-sm">
            <span className="font-semibold">Product</span>
            <a
              href="#features"
              className="text-muted-foreground hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-muted-foreground hover:text-foreground"
            >
              How it works
            </a>
            <a
              href="#faq"
              className="text-muted-foreground hover:text-foreground"
            >
              FAQ
            </a>
          </nav>
          <nav aria-label="Account" className="flex flex-col gap-2 text-sm">
            <span className="font-semibold">Account</span>
            <Link
              href="/login"
              className="text-muted-foreground hover:text-foreground"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-muted-foreground hover:text-foreground"
            >
              Get started
            </Link>
          </nav>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>
            Built by{" "}
            <a
              href={AUTHOR.url}
              target="_blank"
              rel="noopener noreferrer author"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {AUTHOR.name}
            </a>
            . © {new Date().getFullYear()} {SITE.name}.
          </p>
          <div className="flex items-center gap-3">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer me"
                aria-label={`${AUTHOR.name} on ${s.label}`}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                <s.icon className="h-4 w-4" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
