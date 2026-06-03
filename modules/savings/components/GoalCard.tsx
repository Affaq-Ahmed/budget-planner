"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { Check, Pencil, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { fromCents } from "@/lib/format";
import { toast } from "@/hooks/use-toast";
import { archiveSavingsGoal } from "../actions/archive-goal";
import { GoalFormDialog } from "./GoalFormDialog";
import type {
  SavingsGoalWithProgress,
  SavingCategoryOption,
} from "../queries/types";

interface Props {
  goal: SavingsGoalWithProgress;
  currency: string;
  locale: string;
  categories: readonly SavingCategoryOption[];
}

function daysLeftLabel(targetDate: string | null): string | null {
  if (!targetDate) return null;
  const d = differenceInCalendarDays(parseISO(targetDate), new Date());
  if (d < 0) return `${Math.abs(d)} days past target`;
  if (d === 0) return "Target date today";
  return `${d} days remaining`;
}

export function GoalCard({ goal, currency, locale, categories }: Props) {
  const router = useRouter();
  const [editOpen, setEditOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const percent =
    goal.target_amount_cents > 0
      ? (goal.current_cents / goal.target_amount_cents) * 100
      : 0;

  function onComplete() {
    if (!confirm(`Mark "${goal.name}" complete?`)) return;
    startTransition(async () => {
      const result = await archiveSavingsGoal({ id: goal.id });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`Goal "${goal.name}" archived`);
      router.refresh();
    });
  }

  const daysLabel = daysLeftLabel(goal.target_date);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{goal.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {goal.category_name && (
                <Badge variant="secondary" className="gap-1">
                  <span
                    aria-hidden
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        goal.category_color ?? "hsl(var(--muted-foreground))",
                    }}
                  />
                  {goal.category_name}
                </Badge>
              )}
              {goal.reached && (
                <Badge variant="income" className="gap-1">
                  <Trophy className="h-3 w-3" />
                  Reached
                </Badge>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${goal.name}`}
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Mark ${goal.name} complete`}
              disabled={pending}
              onClick={onComplete}
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span data-money className="font-semibold tabular-nums">
              {fromCents(goal.current_cents, currency, locale)}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              / {fromCents(goal.target_amount_cents, currency, locale)}
            </span>
          </div>
          <Progress
            value={percent}
            barClassName={goal.reached ? "bg-emerald-500" : "bg-sky-500"}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {goal.target_date ? (
            <span>
              Target {format(parseISO(goal.target_date), "MMM d, yyyy")}
            </span>
          ) : (
            <span className="italic">No target date</span>
          )}
          {daysLabel && <span>{daysLabel}</span>}
        </div>
      </CardContent>

      <GoalFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        currency={currency}
        categories={categories}
        initial={{
          id: goal.id,
          name: goal.name,
          target_amount_cents: goal.target_amount_cents,
          target_date: goal.target_date,
          category_id: goal.category_id,
        }}
      />
    </Card>
  );
}
