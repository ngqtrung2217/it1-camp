import { supabase } from "./supabase";

export interface SessionData {
  createdAt: number;
  expiresAt: number;
}

export class AuthService {
  private static readonly SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  private static readonly SECRET_KEY = process.env.SESSION_SECRET || "default-secret-key-change-in-production";

  // Tạo session token
  static async createSession(): Promise<string> {
    const sessionData: SessionData = {
      createdAt: Date.now(),
      expiresAt: Date.now() + this.SESSION_DURATION,
    };

    // Encode session data
    const dataStr = JSON.stringify(sessionData);
    const token = Buffer.from(dataStr).toString("base64");
    
    // Create signature using Web Crypto API (Edge Runtime compatible)
    const signature = await this.createSignature(token);
    
    return `${token}.${signature}`;
  }

  // Verify session token
  static async verifySession(token: string): Promise<boolean> {
    try {
      // Split token and signature
      const [tokenData, signature] = token.split(".");
      
      if (!tokenData || !signature) {
        return false;
      }

      // Verify signature
      const expectedSignature = await this.createSignature(tokenData);
      if (signature !== expectedSignature) {
        return false;
      }

      // Decode session data
      const dataStr = Buffer.from(tokenData, "base64").toString();
      const sessionData: SessionData = JSON.parse(dataStr);

      // Check expiration
      if (Date.now() > sessionData.expiresAt) {
        return false;
      }

      // CRITICAL: Check if password was changed after this session was created
      const { data: settings } = await supabase
        .from("event_settings")
        .select("password_changed_at")
        .single();

      if (settings?.password_changed_at) {
        const passwordChangedAt = new Date(settings.password_changed_at).getTime();
        // If password was changed AFTER this session was created, invalidate it
        if (passwordChangedAt > sessionData.createdAt) {
          console.log("Session invalidated: password changed after session creation");
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error("Session verification error:", error);
      return false;
    }
  }

  // Verify admin password
  static async verifyPassword(password: string): Promise<boolean> {
    try {
      const { data: settings } = await supabase
        .from("event_settings")
        .select("admin_password")
        .single();

      if (!settings) return false;

      return settings.admin_password === password;
    } catch (error) {
      console.error("Password verification error:", error);
      return false;
    }
  }

  // Update password và invalidate tất cả sessions
  static async updatePassword(newPassword: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("event_settings")
        .update({
          admin_password: newPassword,
          password_changed_at: new Date().toISOString(), // Set timestamp để invalidate tất cả sessions cũ
        })
        .eq("id", 1); // Assuming single row

      if (error) {
        console.error("Password update error:", error);
        return false;
      }

      console.log("Password updated and all old sessions invalidated");
      return true;
    } catch (error) {
      console.error("Password update error:", error);
      return false;
    }
  }

  // Create HMAC signature using Web Crypto API (Edge Runtime compatible)
  private static async createSignature(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(this.SECRET_KEY);
    const messageData = encoder.encode(data);

    // Import key for HMAC
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    // Sign the data
    const signature = await crypto.subtle.sign("HMAC", key, messageData);

    // Convert to hex string
    return Array.from(new Uint8Array(signature))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
}
