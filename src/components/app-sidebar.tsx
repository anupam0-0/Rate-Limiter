"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  Boxes,
  ChevronDown,
  CircleDot,
  Clock,
  Coins,
  Cpu,
  Database,
  Droplets,
  Flame,
  Gauge,
  GitBranch,
  Hash,
  Home,
  Layers,
  LayoutDashboard,
  ListFilter,
  Moon,
  Network,
  RefreshCw,
  Repeat,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sun,
  Tag,
  TimerReset,
  Workflow,
  type LucideIcon,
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge: string;
  iconClass?: string;
}

interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
  algoGroup?: {
    label: string;
    icon: LucideIcon;
    iconClass: string;
    items: NavItem[];
  };
}

const NAV_SECTIONS: NavSection[] = [
  {
    id: "home",
    label: "Overview",
    items: [
      { title: "Home", href: "/", icon: Home, badge: "Start", iconClass: "text-zinc-300" },
    ],
  },
  {
    id: "rate-limiters",
    label: "Rate Limiters",
    items: [
      { title: "Overview & Compare", href: "/rate-limit", icon: LayoutDashboard, badge: "5-in-1", iconClass: "text-emerald-400" },
    ],
    algoGroup: {
      label: "RL Algos",
      icon: Gauge,
      iconClass: "text-green-400",
      items: [
        { title: "Token Bucket", href: "/token-bucket", icon: Coins, badge: "O(1)" },
        { title: "Leaky Bucket", href: "/leaky-bucket", icon: Droplets, badge: "O(1)" },
        { title: "Fixed Window", href: "/fixed-window", icon: Gauge, badge: "O(1)" },
        { title: "Sliding Window Log", href: "/sliding-window-log", icon: ListFilter, badge: "Exact" },
        { title: "Sliding Window Counter", href: "/sliding-window-counter", icon: SlidersHorizontal, badge: "Hybrid" },
      ],
    },
  },
  {
    id: "load-balancers",
    label: "Load Balancers",
    items: [
      { title: "LB Overview", href: "/lb", icon: Network, badge: "5-in-1", iconClass: "text-sky-400" },
    ],
    algoGroup: {
      label: "LB Algos",
      icon: Network,
      iconClass: "text-blue-400",
      items: [
        { title: "Round Robin", href: "/lb/round-robin", icon: RefreshCw, badge: "O(1)" },
        { title: "Weighted RR", href: "/lb/weighted-round-robin", icon: Scale, badge: "Smooth" },
        { title: "Least Connections", href: "/lb/least-connections", icon: GitBranch, badge: "Active" },
        { title: "IP Hash", href: "/lb/ip-hash", icon: Hash, badge: "Sticky" },
        { title: "Random / P2C", href: "/lb/random", icon: Shuffle, badge: "O(1)" },
      ],
    },
  },
  {
    id: "cache",
    label: "Caching",
    items: [
      { title: "Types of Caches", href: "/cache/types", icon: Layers, badge: "5 Tiers", iconClass: "text-red-400" },
      { title: "Cache Patterns", href: "/cache/patterns", icon: Repeat, badge: "R/W", iconClass: "text-rose-400" },
      { title: "Cache Invalidation", href: "/cache/invalidation", icon: Tag, badge: "Fresh", iconClass: "text-pink-400" },
      { title: "Stampede Protection", href: "/caching/stampede", icon: ShieldCheck, badge: "XFetch", iconClass: "text-red-300" },
    ],
    algoGroup: {
      label: "Cache Algos",
      icon: Database,
      iconClass: "text-pink-300",
      items: [
        { title: "Overview (5-in-1)", href: "/cache", icon: Database, badge: "Compare" },
        { title: "LRU", href: "/cache/lru", icon: Flame, badge: "O(1)" },
        { title: "LFU", href: "/cache/lfu", icon: Layers, badge: "Freq" },
        { title: "FIFO", href: "/cache/fifo", icon: ListFilter, badge: "Queue" },
        { title: "Clock (2nd Chance)", href: "/cache/clock", icon: Clock, badge: "Ring" },
        { title: "ARC (Adaptive)", href: "/cache/arc", icon: Cpu, badge: "ZFS" },
      ],
    },
  },
  {
    id: "resilience",
    label: "Resilience",
    items: [
      { title: "Circuit Breaker", href: "/resilience/circuit-breaker", icon: ShieldAlert, badge: "FSM", iconClass: "text-slate-300" },
      { title: "Consistent Hashing", href: "/resilience/consistent-hash", icon: CircleDot, badge: "Ring", iconClass: "text-[#d6c7a9]" },
      { title: "Retry & Jitter", href: "/resilience/retry-jitter", icon: TimerReset, badge: "Backoff", iconClass: "text-[#c3b091]" },
      { title: "Bulkhead", href: "/resilience/bulkhead", icon: Boxes, badge: "Pools", iconClass: "text-stone-400" },
    ],
  },
  {
    id: "architecture",
    label: "Architecture",
    items: [
      { title: "E2E Pipeline", href: "/pipeline", icon: Workflow, badge: "6-Stage", iconClass: "text-red-300" },
    ],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [isDark, setIsDark] = React.useState(true);
  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>({
    "rate-limiters": true,
    "load-balancers": true,
    cache: true,
    resilience: true,
    architecture: true,
  });
  const [openAlgoGroups, setOpenAlgoGroups] = React.useState<Record<string, boolean>>({
    "rate-limiters": false,
    "load-balancers": false,
    cache: false,
  });

  React.useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAlgoGroup = (id: string) => {
    setOpenAlgoGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="px-2 py-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Activity className="size-4" />
          </div>
          <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold tracking-tight">
              Traffic Lab
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              Rate · LB · Cache · Resilience
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator className="mx-0" />

      <SidebarContent>
        {NAV_SECTIONS.map((section, idx) => {
          const isOpen = openSections[section.id] ?? true;
          return (
            <React.Fragment key={section.id}>
              {idx > 0 && <SidebarSeparator className="mx-0" />}
              <SidebarGroup className="px-0">
                <SidebarGroupLabel
                  render={
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className="flex w-full items-center justify-between cursor-pointer hover:text-foreground transition-colors"
                    />
                  }
                >
                  <span>{section.label}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 0 : -90 }}
                    transition={{ duration: 0.18 }}
                    className="group-data-[collapsible=icon]:hidden"
                  >
                    <ChevronDown className="size-3.5" />
                  </motion.span>
                </SidebarGroupLabel>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <SidebarGroupContent>
                        <SidebarMenu>
                          {section.items.map((item) => {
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
                                  <span className="flex min-w-0 items-center gap-2 truncate">
                                    <Icon className={`size-4 shrink-0 ${item.iconClass ?? ""}`} />
                                    <span className="truncate">{item.title}</span>
                                  </span>
                                  <Badge
                                    variant="secondary"
                                    className="ml-auto shrink-0 h-4 px-1.5 text-[10px] font-mono group-data-[collapsible=icon]:hidden"
                                  >
                                    {item.badge}
                                  </Badge>
                                </SidebarMenuButton>
                              </SidebarMenuItem>
                            );
                          })}

                          {section.algoGroup && (() => {
                            const groupOpen = openAlgoGroups[section.id] ?? false;
                            const GroupIcon = section.algoGroup.icon;
                            return (
                              <SidebarMenuItem>
                                <SidebarMenuButton
                                  onClick={() => toggleAlgoGroup(section.id)}
                                  tooltip={section.algoGroup.label}
                                  className="flex items-center justify-between w-full cursor-pointer"
                                >
                                  <span className="flex min-w-0 items-center gap-2 truncate">
                                    <GroupIcon className={`size-4 shrink-0 ${section.algoGroup.iconClass}`} />
                                    <span className="truncate">{section.algoGroup.label}</span>
                                  </span>
                                  <motion.span
                                    animate={{ rotate: groupOpen ? 0 : -90 }}
                                    transition={{ duration: 0.18 }}
                                    className="ml-auto group-data-[collapsible=icon]:hidden"
                                  >
                                    <ChevronDown className="size-3.5" />
                                  </motion.span>
                                </SidebarMenuButton>

                                <AnimatePresence initial={false}>
                                  {groupOpen && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: "auto", opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.2, ease: "easeInOut" }}
                                      className="overflow-hidden"
                                    >
                                      <SidebarMenuSub>
                                        {section.algoGroup.items.map((sub) => {
                                          const isSubActive = pathname === sub.href;
                                          const SubIcon = sub.icon;
                                          return (
                                            <SidebarMenuSubItem key={sub.href}>
                                              <SidebarMenuSubButton
                                                render={<Link href={sub.href} />}
                                                isActive={isSubActive}
                                                className="flex items-center justify-between w-full"
                                              >
                                                <span className="flex min-w-0 items-center gap-2 truncate">
                                                  <SubIcon className="size-3.5 shrink-0" />
                                                  <span className="truncate">{sub.title}</span>
                                                </span>
                                                <Badge
                                                  variant="secondary"
                                                  className="ml-auto shrink-0 h-4 px-1 text-[9px] font-mono"
                                                >
                                                  {sub.badge}
                                                </Badge>
                                              </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                          );
                                        })}
                                      </SidebarMenuSub>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </SidebarMenuItem>
                            );
                          })()}
                        </SidebarMenu>
                      </SidebarGroupContent>
                    </motion.div>
                  )}
                </AnimatePresence>
              </SidebarGroup>
            </React.Fragment>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="px-2 py-3">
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
