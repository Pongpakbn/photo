import type { MetadataRoute } from "next";

// ติดตั้งไว้หน้าจอโฮม Safari จะได้ไม่ล้างข้อมูลเมื่อไม่ได้เปิดนาน
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "สมุดของเรา",
    short_name: "สมุดของเรา",
    lang: "th",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#16181d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
