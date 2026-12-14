import { Geist, Geist_Mono } from "next/font/google";
import "primeicons/primeicons.css";
import "./globals.css";
import { PrimeProvider } from "@/components/PrimeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "HRMS Employee Portal",
  description:
    "Employee onboarding, authentication, and HRMS management portal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link
          id="theme-link"
          rel="stylesheet"
          href="/themes/lara-light-blue/theme.css"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PrimeProvider>{children}</PrimeProvider>
      </body>
    </html>
  );
}
