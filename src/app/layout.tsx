import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ConvexClientProvider } from "./ConvexClientProvider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Document Parsing Agent | Maxim",
  description:
    "An LLM-powered document parser showcasing insurance claim processing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ConvexAuthNextjsServerProvider>
      <html lang="en">
        <body
          className={`${geistSans.variable} ${geistMono.variable} h-screen overflow-auto antialiased`}
        >
          <div className="flex min-h-full flex-col">
            <ConvexClientProvider>
              <div className="flex flex-1 flex-col">{children}</div>
              <Toaster richColors closeButton position="top-right" />
            </ConvexClientProvider>
          </div>
        </body>
      </html>
    </ConvexAuthNextjsServerProvider>
  );
}
