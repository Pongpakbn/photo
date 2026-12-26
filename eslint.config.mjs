import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ธีมรับข้อมูลเป็น props อย่างเดียว เพิ่มธีมใหม่จึงไม่กระทบข้อมูล import ได้เฉพาะ type
const DATA_PATTERN = {
  group: ["**/lib/store", "**/lib/db", "**/lib/use-photo-urls", "dexie", "dexie-react-hooks"],
  message: "ธีมห้ามอ่านเขียนข้อมูลเอง รับเป็น props จากส่วนกลาง (import type ได้)",
  allowTypeImports: true,
};

// ของที่ใช้ร่วมอยู่ใน components/ หรือ lib/ ธีมหนึ่งจึงไม่ต้องดึงโค้ดของอีกธีม
const themeRules = readdirSync(new URL("./components/themes", import.meta.url)).map((theme) => ({
  files: [`components/themes/${theme}/**/*.{ts,tsx}`],
  rules: {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: [
          DATA_PATTERN,
          { regex: `^\\.\\./(?!\\.\\./)|components/themes/(?!${theme}(/|$))`, message: "ธีมห้าม import ข้ามธีม" },
        ],
      },
    ],
  },
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...themeRules,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
