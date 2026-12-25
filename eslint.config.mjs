import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // ธีมรับข้อมูลเป็น props อย่างเดียว เพิ่มธีมใหม่จึงไม่กระทบข้อมูล import ได้เฉพาะ type
  {
    files: ["components/themes/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/lib/store", "**/lib/db", "**/lib/use-photo-urls", "dexie", "dexie-react-hooks"],
              message: "ธีมห้ามอ่านเขียนข้อมูลเอง รับเป็น props จากส่วนกลาง (import type ได้)",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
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
