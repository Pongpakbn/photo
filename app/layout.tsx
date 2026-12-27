import type { Metadata, Viewport } from "next";
import "@fontsource/chonburi/400.css";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "@fontsource/playpen-sans-thai/500.css";
import MotionProvider from "@/components/MotionProvider";
import AskDialog from "@/components/AskDialog";
import NoteAlert from "@/components/NoteAlert";
import SearchProvider from "@/components/SearchProvider";
import ServiceWorker from "@/components/ServiceWorker";
import ThemeProvider from "@/components/ThemeProvider";
import { themeScript } from "@/lib/theme-choice";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snapsake",
  description: "สมุดภาพท่องเที่ยวส่วนตัว แยกตามปีและเดือน เก็บในเครื่อง",
  appleWebApp: {
    capable: true,
    title: "Snapsake",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f1ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // สคริปต์ใน head ใส่ data-theme ก่อน React ทำงาน
    <html lang="th" className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </head>
      <body className="font-sans">
        <MotionProvider>
          <ThemeProvider>
            <SearchProvider>{children}</SearchProvider>
          </ThemeProvider>
        </MotionProvider>
        <NoteAlert />
        <AskDialog />
        <ServiceWorker />
      </body>
    </html>
  );
}
