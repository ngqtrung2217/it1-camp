"use client";

import { useDeviceGuard } from "@/hooks/useDeviceGuard";
import { WaitingScreen } from "@/components/station";

interface DeviceGuardProps {
  children: React.ReactNode;
}

export function DeviceGuard({ children }: DeviceGuardProps) {
  const { isChecking, isAuthorized } = useDeviceGuard();

  if (isChecking) {
    return (
      <WaitingScreen
        message="Verifying device access..."
        subMessage="Please wait while we check your permissions"
      />
    );
  }

  if (!isAuthorized) {
    return null; // Hook will redirect
  }

  return <>{children}</>;
}
