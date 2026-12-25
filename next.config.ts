import type { NextConfig } from "next";

// ไม่เปิด cacheComponents: มันซ่อนหน้าเก่าไว้แทนการ unmount ซึ่งทำให้ layoutId ซ้ำกันได้
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
