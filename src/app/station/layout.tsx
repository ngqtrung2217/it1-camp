"use client";

import { usePathname } from "next/navigation";
import { DeviceGuard } from "@/components/guards";

export default function StationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  // Don't apply guard to the main station page (lobby)
  if (pathname === "/station") {
    return <>{children}</>;
  }

  // Apply guard to all game pages
  return <DeviceGuard>{children}</DeviceGuard>;
}
