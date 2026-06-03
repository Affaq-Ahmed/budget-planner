import {
  LayoutDashboard,
  ArrowRightLeft,
  Wallet,
  PiggyBank,
  Landmark,
  BarChart3,
  History,
  Tags,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

// Content model for the landing page. Kept as plain data so the FAQ UI and the
// FAQPage JSON-LD render from the exact same source (no drift).

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Tailwind text color class, usually a money token, for the icon. */
  tone: string;
}

export const FEATURES: readonly Feature[] = [
  {
    icon: LayoutDashboard,
    title: "Dashboard at a glance",
    description:
      "Income, spending, and both savings figures up top — plus a live month-end projection so you always know where you'll land.",
    tone: "text-[hsl(var(--primary))]",
  },
  {
    icon: ArrowRightLeft,
    title: "Fast transactions",
    description:
      "Quick-add in two taps, filter and search instantly, and undo mistakes. Income, expense, saving, or debt — all in one flow.",
    tone: "text-[hsl(var(--money-expense))]",
  },
  {
    icon: Wallet,
    title: "Income-first budgets",
    description:
      "A guided setup wizard splits real income across categories, with progress bars and per-category projections as the month runs.",
    tone: "text-[hsl(var(--money-income))]",
  },
  {
    icon: PiggyBank,
    title: "Two-figure savings",
    description:
      "See money you deliberately set aside and money you saved by underspending — never blended into one vague number.",
    tone: "text-[hsl(var(--money-saving))]",
  },
  {
    icon: Landmark,
    title: "Debt tracking",
    description:
      "Track what you owe and what you're owed, log payments, and watch the remaining balance compute itself.",
    tone: "text-[hsl(var(--money-debt))]",
  },
  {
    icon: BarChart3,
    title: "Analytics & insights",
    description:
      "Category breakdowns, spending trends, and budget-vs-actual charts that turn raw entries into decisions.",
    tone: "text-[hsl(var(--primary))]",
  },
  {
    icon: History,
    title: "Monthly history",
    description:
      "Every past month is archived as a read-only snapshot, so you can revisit exactly how a month played out.",
    tone: "text-[hsl(var(--money-saving))]",
  },
  {
    icon: Tags,
    title: "Categories & accounts",
    description:
      "Organize money your way with custom categories and accounts — archived, never lost, when you stop using them.",
    tone: "text-[hsl(var(--money-income))]",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    description:
      "Install it like a native app. Log transactions with no signal and they sync automatically the moment you reconnect.",
    tone: "text-[hsl(var(--money-debt))]",
  },
];

export interface Step {
  title: string;
  description: string;
}

export const STEPS: readonly Step[] = [
  {
    title: "Sign up & onboard",
    description:
      "Create an account, pick your currency, and start with sensible default categories in under a minute.",
  },
  {
    title: "Plan your month",
    description:
      "Enter your income and let the wizard allocate it across budgets — or copy last month and tweak.",
  },
  {
    title: "Track & learn",
    description:
      "Log as you spend and watch the dashboard, projections, and insights update in real time.",
  },
];

export interface Highlight {
  title: string;
  description: string;
}

export const HIGHLIGHTS: readonly Highlight[] = [
  {
    title: "Offline-first PWA",
    description: "Installable, fast, and fully usable without a connection.",
  },
  {
    title: "Your data, your call",
    description: "Export everything to CSV or delete your account anytime.",
  },
  {
    title: "Light & dark",
    description:
      "A polished theme for both, with money colors that read clearly.",
  },
  {
    title: "Built for mobile",
    description:
      "One-handed bottom navigation and a quick-add button always in reach.",
  },
];

export interface Faq {
  question: string;
  answer: string;
}

export const FAQS: readonly Faq[] = [
  {
    question: "What is Cashboard?",
    answer:
      "Cashboard is a free, offline-first budget planner built by Affaq Ahmed. It helps you plan income-first monthly budgets and track expenses, savings, and debts, with live insights and a dashboard that projects where your month will end.",
  },
  {
    question: "Is Cashboard free to use?",
    answer:
      "Yes. Cashboard is free to sign up and use. You can track unlimited transactions, budgets, savings goals, and debts.",
  },
  {
    question: "Does Cashboard work offline?",
    answer:
      "Yes. Cashboard is a Progressive Web App you can install on your phone or desktop. Pages you've visited keep working offline, and any transaction you add while offline is queued and synced automatically when you reconnect.",
  },
  {
    question: "How is Cashboard different from a spreadsheet?",
    answer:
      "Cashboard is income-first: you allocate real income across budgets and it tracks progress, projects month-end outcomes, and shows two distinct savings figures — money you set aside and money saved by underspending — instead of one blended number.",
  },
  {
    question: "Can I export my data?",
    answer:
      "Yes. You can export your full transaction history to CSV at any time from Settings, and you can permanently delete your account and all of its data whenever you want.",
  },
  {
    question: "Who made Cashboard?",
    answer:
      "Cashboard was designed and built by Affaq Ahmed, a full-stack developer. You can find more of his work at affaqahmed.com.",
  },
];
