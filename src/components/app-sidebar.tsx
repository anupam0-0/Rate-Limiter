"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  Coins,
  Droplets,
  Gauge,
  LayoutDashboard,
  ListFilter,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const NAV_ITEMS = [
  {
    title: "Overview & Compare",
    href: "/",
    icon: LayoutDashboard,
    badge: "5-in-1",
  },
  {
    title: "Token Bucket",
    href: "/token-bucket",
    icon: Coins,
    badge: "O(1)",
  },
  {
    title: "Leaky Bucket",
    href: "/leaky-bucket",
    icon: Droplets,
    badge: "O(1)",
  },
  {
    title: "Fixed Window",
    href: "/fixed-window",
    icon: Gauge,
    badge: "O(1)",
  },
  {
    title: "Sliding Window Log",
    href: "/sliding-window-log",
    icon: ListFilter,
    badge: "Exact",
  },
  {
    title: "Sliding Window Counter",
    href: "/sliding-window-counter",
    icon: SlidersHorizontal,
    badge: "Hybrid",
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [isDark, setIsDark] = React.useState(true);

  React.useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-3 py-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Activity className="size-4" />
          </div>
          <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold tracking-tight">
              RateLimit Lab
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              Bun · Next.js · Motion
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Algorithms</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href} className="relative">
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-md bg-sidebar-accent border border-sidebar-border/80 shadow-xs pointer-events-none"
                      />
                    )}
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={isActive}
                      tooltip={item.title}
                      className="relative z-10 data-[active=true]:bg-transparent flex items-center justify-between w-full"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </span>
                      <Badge
                        variant="secondary"
                        className="ml-auto h-4 px-1.5 text-[10px] font-mono group-data-[collapsible=icon]:hidden"
                      >
                        {item.badge}
                      </Badge>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <span className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            Theme
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
