import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const moduleBoundaryRule = {
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: [
            "@/modules/*/components",
            "@/modules/*/components/**",
            "@/modules/*/actions",
            "@/modules/*/actions/**",
            "@/modules/*/queries",
            "@/modules/*/queries/**",
            "@/modules/*/schemas",
            "@/modules/*/schemas/**",
            "@/modules/*/hooks",
            "@/modules/*/hooks/**",
          ],
          message:
            "Import from a module's barrel ('@/modules/transactions') or its server-only barrel ('@/modules/transactions/server'), not its internals.",
        },
      ],
    },
  ],
};

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "public/sw.js",
      "public/workbox-*.js",
    ],
  },
  {
    files: ["app/**/*.{ts,tsx}", "modules/**/*.{ts,tsx}"],
    rules: moduleBoundaryRule,
  },
  {
    // Module barrels themselves may import their own internals.
    files: ["modules/*/index.ts", "modules/*/server.ts"],
    rules: { "no-restricted-imports": "off" },
  },
];

export default eslintConfig;
