"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CURRENCY_OPTIONS,
  STARTER_CATEGORIES,
  ACCOUNT_TYPE_LABELS,
  type StarterCategory,
} from "@/lib/constants";
import { ACCOUNT_TYPES, type AccountType } from "@/types/enums";
import { completeOnboarding } from "../actions/complete-onboarding";

type Step = 0 | 1 | 2 | 3;

interface State {
  fullName: string;
  currency: string;
  locale: string;
  timezone: string;
  selectedCategories: Set<string>; // by `${name}|${type}`
  accountName: string;
  accountType: AccountType;
}

const catKey = (c: StarterCategory) => `${c.name}|${c.type}`;

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function detectLocale(): string {
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }
  return "en-US";
}

export function OnboardingWizard({
  defaultFullName = "",
  defaultEmail = "",
}: {
  defaultFullName?: string;
  defaultEmail?: string;
}) {
  const [step, setStep] = useState<Step>(0);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [state, setState] = useState<State>({
    fullName: defaultFullName,
    currency: "USD",
    locale: "en-US",
    timezone: "UTC",
    selectedCategories: new Set(STARTER_CATEGORIES.map(catKey)),
    accountName: "Cash",
    accountType: "cash",
  });

  useEffect(() => {
    setState((s) => ({
      ...s,
      timezone: detectTimezone(),
      locale: detectLocale(),
    }));
  }, []);

  const selectedCategoryRows = useMemo(
    () =>
      STARTER_CATEGORIES.filter((c) => state.selectedCategories.has(catKey(c))),
    [state.selectedCategories],
  );

  const canSubmit =
    state.fullName.trim().length > 0 &&
    /^[A-Z]{3}$/.test(state.currency) &&
    state.locale.length >= 2 &&
    state.timezone.length > 0 &&
    selectedCategoryRows.length > 0 &&
    state.accountName.trim().length > 0;

  function next() {
    setStep((s) => Math.min(s + 1, 3) as Step);
  }
  function back() {
    setStep((s) => Math.max(s - 1, 0) as Step);
  }

  function toggleCategory(key: string) {
    setState((s) => {
      const copy = new Set(s.selectedCategories);
      if (copy.has(key)) copy.delete(key);
      else copy.add(key);
      return { ...s, selectedCategories: copy };
    });
  }

  function submit() {
    setServerError(null);
    startTransition(async () => {
      const result = await completeOnboarding({
        fullName: state.fullName,
        currency: state.currency,
        locale: state.locale,
        timezone: state.timezone,
        categories: selectedCategoryRows,
        account: {
          name: state.accountName,
          type: state.accountType,
          openingBalanceCents: "0",
        },
      });
      if (result && "error" in result) setServerError(result.error);
    });
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 rounded-lg border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Step {step + 1} of 4
        </p>
        <h1 className="text-2xl font-semibold">
          {step === 0 && "Welcome"}
          {step === 1 && "Pick your currency"}
          {step === 2 && "Starter categories"}
          {step === 3 && "Your first account"}
        </h1>
        {defaultEmail && step === 0 && (
          <p className="text-sm text-muted-foreground">
            Signed in as {defaultEmail}
          </p>
        )}
      </div>

      {step === 0 && (
        <div className="space-y-3">
          <Label htmlFor="fullName">Your name</Label>
          <Input
            id="fullName"
            value={state.fullName}
            onChange={(e) =>
              setState((s) => ({ ...s, fullName: e.target.value }))
            }
            placeholder="Jane Doe"
          />
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="currency">Currency</Label>
            <Select
              id="currency"
              value={state.currency}
              onChange={(e) =>
                setState((s) => ({ ...s, currency: e.target.value }))
              }
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="locale">Locale</Label>
            <Input
              id="locale"
              value={state.locale}
              onChange={(e) =>
                setState((s) => ({ ...s, locale: e.target.value }))
              }
            />
            <p className="text-xs text-muted-foreground">
              Affects number and date formatting.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Time zone</Label>
            <Input
              id="timezone"
              value={state.timezone}
              onChange={(e) =>
                setState((s) => ({ ...s, timezone: e.target.value }))
              }
            />
            <p className="text-xs text-muted-foreground">
              We detected this from your browser — change if it&apos;s wrong.
            </p>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            We&apos;ll create these for you. You can edit them later.
          </p>
          <ul className="divide-y rounded-md border">
            {STARTER_CATEGORIES.map((c) => {
              const key = catKey(c);
              const checked = state.selectedCategories.has(key);
              return (
                <li
                  key={key}
                  className="flex items-center justify-between px-3 py-2"
                >
                  <label
                    htmlFor={`cat-${key}`}
                    className="flex flex-1 cursor-pointer items-center gap-3"
                  >
                    <span
                      aria-hidden
                      className="inline-block h-3 w-3 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">
                      {c.type}
                    </span>
                  </label>
                  <Checkbox
                    id={`cat-${key}`}
                    checked={checked}
                    onChange={() => toggleCategory(key)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="accountName">Account name</Label>
            <Input
              id="accountName"
              value={state.accountName}
              onChange={(e) =>
                setState((s) => ({ ...s, accountName: e.target.value }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accountType">Type</Label>
            <Select
              id="accountType"
              value={state.accountType}
              onChange={(e) =>
                setState((s) => ({
                  ...s,
                  accountType: e.target.value as AccountType,
                }))
              }
            >
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACCOUNT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>
        </div>
      )}

      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}

      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          type="button"
          onClick={back}
          disabled={step === 0 || pending}
        >
          Back
        </Button>
        {step < 3 ? (
          <Button type="button" onClick={next} disabled={pending}>
            Continue
          </Button>
        ) : (
          <Button
            type="button"
            onClick={submit}
            disabled={pending || !canSubmit}
          >
            {pending ? "Finishing…" : "Finish setup"}
          </Button>
        )}
      </div>
    </div>
  );
}
