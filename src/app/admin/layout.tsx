"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  LayoutDashboard,
  Monitor,
  Users,
  Settings,
  Gamepad2,
  Activity,
  Home,
  Menu,
  X,
  Bell,
  Search,
  LogOut,
  Shield,
  ChevronRight,
  Image,
  Terminal,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { GlitchText } from "@/components/ui";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/tasks", label: "Task Management", icon: Gamepad2 },
  { href: "/admin/teams", label: "Teams", icon: Users },
  { href: "/admin/devices", label: "Devices", icon: Monitor },
  { href: "/admin/gallery", label: "Drawing Gallery", icon: Image },
  { href: "/admin/activity", label: "Activity Log", icon: Activity },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

// Mini circuit pattern for sidebar
const SidebarCircuit = () => (
  <svg className="absolute inset-0 w-full h-full opacity-5 pointer-events-none">
    <defs>
      <pattern
        id="sidebarCircuit"
        x="0"
        y="0"
        width="60"
        height="60"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M 5 30 L 20 30 L 25 25 L 35 25 M 30 5 L 30 15 L 35 20 M 45 55 L 45 40 L 55 30"
          fill="none"
          stroke="var(--neon-cyan)"
          strokeWidth="0.5"
        />
        <circle cx="20" cy="30" r="1.5" fill="var(--neon-cyan)" />
        <circle cx="35" cy="25" r="1.5" fill="var(--neon-cyan)" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#sidebarCircuit)" />
  </svg>
);

// Status indicator component
const StatusIndicator = ({ online = true }: { online?: boolean }) => (
  <motion.div
    className={cn(
      "w-2 h-2 rounded-full",
      online ? "bg-neon-green" : "bg-neon-red"
    )}
    animate={{ opacity: [1, 0.4, 1] }}
    transition={{ duration: 2, repeat: Infinity }}
  />
);

// Notification badge with animation
const NotificationBadge = () => (
  <motion.span
    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-neon-red"
    animate={{ scale: [1, 1.2, 1] }}
    transition={{ duration: 2, repeat: Infinity }}
  />
);

// Enhanced nav item component
const NavItem = ({
  item,
  isActive,
  sidebarOpen,
  onClick,
}: {
  item: (typeof NAV_ITEMS)[0];
  isActive: boolean;
  sidebarOpen: boolean;
  onClick?: () => void;
}) => (
  <Link
    href={item.href}
    onClick={onClick}
    className={cn(
      "relative flex items-center gap-3 px-4 py-3 rounded-lg transition-all group overflow-hidden",
      isActive ? "text-neon-cyan" : "hover:text-neon-cyan text-foreground/70",
      !sidebarOpen && "justify-center px-2"
    )}
    title={!sidebarOpen ? item.label : undefined}
  >
    {/* Background glow on hover/active */}
    <motion.div
      className={cn(
        "absolute inset-0 rounded-lg",
        isActive
          ? "bg-neon-cyan/10"
          : "bg-transparent group-hover:bg-neon-cyan/5"
      )}
      layoutId={isActive ? "activeNavBg" : undefined}
    />

    {/* Active indicator line */}
    {isActive && (
      <motion.div
        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-neon-cyan rounded-r-full"
        layoutId="activeIndicator"
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      />
    )}

    {/* Icon with glow effect */}
    <div className="relative z-10">
      <item.icon
        className={cn(
          "w-5 h-5 flex-shrink-0 transition-all",
          isActive && "drop-shadow-[0_0_8px_var(--neon-cyan)]"
        )}
      />
    </div>

    {/* Label */}
    {sidebarOpen && (
      <span className="truncate relative z-10 text-sm font-medium">
        {item.label}
      </span>
    )}

    {/* Hover scan effect */}
    <motion.div
      className="absolute inset-0 bg-neon-cyan/10 opacity-0 group-hover:opacity-100"
      initial={{ x: "-100%" }}
      whileHover={{ x: "100%" }}
      transition={{ duration: 0.5 }}
    />
  </Link>
);

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Check authentication
  useEffect(() => {
    const checkAuth = async () => {
      if (pathname === "/admin/login") {
        setIsAuthenticated(true);
        return;
      }

      try {
        const res = await fetch("/api/admin/auth");
        const data = await res.json();

        if (data.authenticated) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
          router.push("/admin/login");
        }
      } catch (error) {
        setIsAuthenticated(false);
        router.push("/admin/login");
      }
    };

    checkAuth();
  }, [pathname, router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      toast.success("Logged out successfully");
      router.push("/admin/login");
    } catch (error) {
      toast.error("Logout failed");
    }
  };

  // Loading state
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <motion.div
            className="w-16 h-16 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full mx-auto mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <motion.p
            className="text-foreground/50 font-mono text-sm"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            VERIFYING ACCESS...
          </motion.p>
        </div>
      </div>
    );
  }

  // Don't show layout for login page
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  // Redirect handled in useEffect
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background relative">
      {/* Subtle background pattern */}
      <div className="fixed inset-0 opacity-[0.02] pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, var(--neon-cyan) 1px, transparent 0)`,
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 border-b border-border bg-background-card/95 backdrop-blur flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <motion.button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-neon-cyan/10 transition-colors"
            whileTap={{ scale: 0.95 }}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 text-neon-cyan" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </motion.button>
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-neon-cyan" />
            <GlitchText text="IT1-CAMP" className="text-lg text-neon-cyan" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-lg hover:bg-neon-cyan/10 transition-colors relative">
            <Bell className="w-5 h-5" />
            <NotificationBadge />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -300 }}
            transition={{ type: "spring", damping: 25 }}
            className="lg:hidden fixed inset-0 z-40 bg-background/98 backdrop-blur pt-16"
          >
            <nav className="p-4 space-y-2">
              {NAV_ITEMS.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  isActive={pathname === item.href}
                  sidebarOpen={true}
                  onClick={() => setMobileMenuOpen(false)}
                />
              ))}
              <hr className="border-border my-4" />
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-lg w-full text-foreground/50 hover:text-neon-red hover:bg-neon-red/10 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 256 : 80 }}
        className="hidden lg:flex flex-col fixed top-0 left-0 h-screen border-r border-border bg-background-card/80 backdrop-blur-xl z-50 overflow-hidden"
      >
        {/* Circuit pattern background */}
        <SidebarCircuit />

        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-border relative">
          {sidebarOpen ? (
            <Link href="/" className="flex items-center gap-2 group">
              <motion.div
                className="p-1.5 rounded-lg bg-neon-cyan/10 group-hover:bg-neon-cyan/20 transition-colors"
                whileHover={{ rotate: 180 }}
                transition={{ duration: 0.3 }}
              >
                <Terminal className="w-5 h-5 text-neon-cyan" />
              </motion.div>
              <GlitchText text="IT1-CAMP" className="text-xl text-neon-cyan" />
            </Link>
          ) : (
            <motion.div
              className="w-10 h-10 rounded-lg bg-neon-cyan/10 flex items-center justify-center mx-auto"
              whileHover={{ scale: 1.05 }}
            >
              <Shield className="w-5 h-5 text-neon-cyan" />
            </motion.div>
          )}
          <motion.button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-neon-cyan/10 transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <motion.div
              animate={{ rotate: sidebarOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronRight className="w-5 h-5 text-foreground/50" />
            </motion.div>
          </motion.button>
        </div>

        {/* System Status (when expanded) */}
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-3 border-b border-border bg-background/50"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <StatusIndicator online />
                <span className="text-foreground/50">SYSTEM</span>
              </div>
              <span className="text-neon-green">ONLINE</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono mt-1">
              <span className="text-foreground/40">
                {currentTime.toLocaleTimeString("en-US", { hour12: false })}
              </span>
              <span className="text-foreground/40">
                {currentTime.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          </motion.div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              isActive={pathname === item.href}
              sidebarOpen={sidebarOpen}
            />
          ))}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-border space-y-1">
          <Link
            href="/"
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg transition-all group",
              "hover:bg-border/50 text-foreground/50 hover:text-foreground",
              !sidebarOpen && "justify-center px-2"
            )}
          >
            <Home className="w-5 h-5 flex-shrink-0 group-hover:text-neon-cyan transition-colors" />
            {sidebarOpen && <span className="text-sm">Back to Home</span>}
          </Link>
          <motion.button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg transition-all w-full group",
              "text-foreground/50 hover:text-neon-red hover:bg-neon-red/10",
              !sidebarOpen && "justify-center px-2"
            )}
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.98 }}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">Logout</span>}
          </motion.button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main
        className={cn(
          "min-h-screen transition-all duration-300 pt-16 lg:pt-0",
          sidebarOpen ? "lg:pl-64" : "lg:pl-20"
        )}
      >
        {/* Top Bar (Desktop) */}
        <div className="hidden lg:flex items-center justify-between h-16 px-6 border-b border-border bg-background-card/50 backdrop-blur-sm sticky top-0 z-40">
          <div className="flex items-center gap-4">
            {/* Search with cyber effect */}
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/30 group-focus-within:text-neon-cyan transition-colors" />
              <input
                type="text"
                placeholder="Search..."
                className="w-72 pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-sm placeholder:text-foreground/30 focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/50 transition-all"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-foreground/30 font-mono hidden lg:block">
                ⌘K
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications */}
            <motion.button
              className="p-2 rounded-lg hover:bg-neon-cyan/10 transition-colors relative"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Bell className="w-5 h-5" />
              <NotificationBadge />
            </motion.button>

            {/* Admin badge */}
            <div className="flex items-center gap-3 pl-4 border-l border-border">
              <motion.div
                className="w-9 h-9 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center"
                whileHover={{ borderColor: "var(--neon-cyan)" }}
              >
                <Shield className="w-4 h-4 text-neon-cyan" />
              </motion.div>
              <div className="text-sm">
                <p className="font-medium">Admin</p>
                <p className="text-xs text-foreground/40 font-mono">
                  root@it1camp
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="p-4 lg:p-6">{children}</div>
      </main>
    </div>
  );
}
