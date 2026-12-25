import type { Metadata, Viewport } from "next";
import "@fontsource/chonburi/400.css";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import MotionProvider from "@/components/MotionProvider";
import ServiceWorker from "@/components/ServiceWorker";
import "./globals.css";

export const metadata: Metadata = {
  title: "สมุดของเรา",
  description: "สมุดภาพท่องเที่ยวส่วนตัว แยกตามปีและเดือน เก็บในเครื่อง",
  appleWebApp: {
    capable: true,
    title: "สมุดของเรา",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#f3efe7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="antialiased">
      <body className="font-sans">
        <MotionProvider>{children}</MotionProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
