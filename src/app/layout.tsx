import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import NavBar from "@/components/NavBar";
import Providers from "@/components/Providers";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Poker Night",
  description: "Chip counts, crazy stats, and the fewest possible payments to settle up.",
  appleWebApp: { capable: true, title: "Poker Night", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#04100b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <Providers>
          <NavBar />
          <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-32 pt-5 sm:px-6 md:pb-16 md:pt-8">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
