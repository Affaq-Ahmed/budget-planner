"use client";

import { Download } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// "Your data" card. Links straight to the CSV export route — a plain anchor so
// the browser handles the download with zero client JS.
export function DataExportCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your data</CardTitle>
        <CardDescription>
          Download every transaction as a CSV file you can open in any
          spreadsheet.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild variant="outline" className="gap-2">
          <a href="/settings/export" download>
            <Download className="h-4 w-4" />
            Export transactions (CSV)
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
