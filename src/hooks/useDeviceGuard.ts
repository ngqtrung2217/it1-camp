import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { DeviceService, EventSettingsService } from "@/lib/supabase-service";
import toast from "react-hot-toast";

export function useDeviceGuard() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    async function checkDeviceAccess() {
      try {
        // Get device fingerprint
        const fp = await FingerprintJS.load();
        const result = await fp.get();
        const fingerprint = result.visitorId;

        // Get device from database
        const device = await DeviceService.getByFingerprint(fingerprint);

        if (!device) {
          toast.error("Device not registered. Redirecting to station...");
          router.push("/station");
          return;
        }

        // Check if device is blocked
        if (device.status === "blocked") {
          toast.error("This device is blocked. Please contact admin.");
          router.push("/station");
          return;
        }

        // Get event settings to check approval requirement
        const settings = await EventSettingsService.get();
        const requireApproval = settings?.require_device_approval ?? true;

        // If approval is required, only approved devices can play
        if (requireApproval && device.status !== "approved") {
          toast.error("Device must be approved before playing.");
          router.push("/station");
          return;
        }

        // If approval is not required, guest/pending/approved can play (blocked already handled above)

        // All checks passed
        setIsAuthorized(true);
      } catch (error) {
        console.error("Device guard error:", error);
        toast.error("Failed to verify device access.");
        router.push("/station");
      } finally {
        setIsChecking(false);
      }
    }

    checkDeviceAccess();
  }, [router]);

  return { isChecking, isAuthorized };
}
