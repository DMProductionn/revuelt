import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const allow = (types) => types.map((type) => ({ to: { element: { type } } }));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "node_modules/**",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      boundaries,
    },
    settings: {
      "boundaries/elements": [
        { type: "app", pattern: "src/app/*" },
        { type: "screens", pattern: "src/screens/*" },
        { type: "pages", pattern: "src/pages/*" },
        { type: "widgets", pattern: "src/widgets/*" },
        { type: "features", pattern: "src/features/*" },
        { type: "entities", pattern: "src/entities/*" },
        { type: "shared", pattern: "src/shared/*" },
      ],
      "boundaries/ignore": ["**/*.test.*", "**/*.spec.*"],
    },
    rules: {
      "boundaries/dependencies": [
        "warn",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: allow(["screens", "pages", "widgets", "features", "entities", "shared"]),
            },
            {
              from: { element: { type: "screens" } },
              allow: allow(["widgets", "features", "entities", "shared"]),
            },
            {
              from: { element: { type: "pages" } },
              allow: allow(["widgets", "features", "entities", "shared"]),
            },
            {
              from: { element: { type: "widgets" } },
              allow: allow(["features", "entities", "shared"]),
            },
            {
              from: { element: { type: "features" } },
              allow: allow(["entities", "shared"]),
            },
            {
              from: { element: { type: "entities" } },
              allow: allow(["entities", "shared"]),
            },
            {
              from: { element: { type: "shared" } },
              allow: allow(["shared"]),
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
