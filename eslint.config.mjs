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
          group: ["@/modules/*/*"],
          message:
            "Import from a module's barrel only (e.g. '@/modules/transactions'), not its internals.",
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
    files: ["modules/*/index.ts"],
    rules: { "no-restricted-imports": "off" },
  },
];

export default eslintConfig;
