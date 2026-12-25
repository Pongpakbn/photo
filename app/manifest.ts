import type { MetadataRoute } from "next";

// ติดตั้งไว้หน้าจอโฮม Safari จะได้ไม่ล้างข้อมูลเมื่อไม่ได้เปิดนาน
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "สมุดของเรา",
    short_name: "สมุดของเรา",
    description: "สมุดภาพท่องเที่ยวส่วนตัว แยกตามปีและเดือน เก็บในเครื่อง",
    lang: "th",
    start_url: "/",
    display: "standalone",
    background_color: "#f3efe7",
    theme_color: "#f3efe7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
