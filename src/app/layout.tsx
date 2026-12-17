import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/app-sidebar";
import { HeaderBreadcrumb } from "@/components/header-breadcrumb";
import { UseCasesBlock } from "@/components/use-cases-block";
import { AgentationToolbar } from "@/components/agentation-toolbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RateLimit Lab — Interactive Rate Limiting Algorithms",
  description:
    "Explore Token Bucket, Leaky Bucket, Fixed Window, Sliding Window Log, and Sliding Window Counter with live Next.js APIs and Motion visualizations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-svh overflow-hidden bg-background text-foreground font-sans">
        <TooltipProvider>
          <SidebarProvider className="h-svh overflow-hidden">
            <AppSidebar />
            <SidebarInset className="min-w-0 overflow-hidden">
              <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 bg-background/80 backdrop-blur-sm">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <HeaderBreadcrumb />
              </header>
              <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 w-full">
                {children}
                <UseCasesBlock />
              </div>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
        <AgentationToolbar />
      </body>
    </html>
  );
}
