import { test, expect } from "@playwright/test";

// Phase 10 acceptance smoke test: signup → onboard → add transaction → see it
// on the dashboard. Requires a Supabase project with email confirmation
// disabled (so signUp returns a session immediately) and the app env vars
// loaded. Run with `npm run test:e2e`.
test("signup, onboard, add a transaction, and see it on the dashboard", async ({
  page,
}) => {
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.com`;
  const password = "Password123!";
  const note = `E2E coffee ${stamp}`;

  // 1. Sign up.
  await page.goto("/signup");
  await page.fill("#fullName", "E2E Tester");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Create account" }).click();

  // 2. Onboarding wizard (4 steps; defaults are valid).
  await expect(page).toHaveURL(/\/onboarding/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue" }).click(); // name
  await page.getByRole("button", { name: "Continue" }).click(); // currency
  await page.getByRole("button", { name: "Continue" }).click(); // categories
  await page.getByRole("button", { name: "Finish setup" }).click(); // account

  // 3. Land on the dashboard.
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

  // 4. Add a transaction via the Quick Add FAB.
  await page.getByRole("button", { name: "New transaction" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#tx-amount").fill("42.50");
  await dialog.locator("#tx-note").fill(note);
  await dialog.getByRole("button", { name: "Add transaction" }).click();

  // 5. The new transaction shows up on the dashboard's recent list.
  await expect(page.getByText(note)).toBeVisible({ timeout: 15_000 });
});
