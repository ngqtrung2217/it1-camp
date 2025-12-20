import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthService, EventSettingsService } from "@/lib/supabase-service";

const SESSION_COOKIE = "it1camp_admin_session";
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Session token with timestamp
function generateToken(): string {
  const timestamp = Date.now();
  return Buffer.from(
    `${timestamp}-${Math.random().toString(36).slice(2)}`
  ).toString("base64");
}

// Extract timestamp from token
function getTokenTimestamp(token: string): number {
  try {
    const decoded = Buffer.from(token, "base64").toString();
    const timestamp = parseInt(decoded.split("-")[0]);
    return isNaN(timestamp) ? 0 : timestamp;
  } catch {
    return 0;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { password, action } = await request.json();

    if (action === "logout") {
      const cookieStore = await cookies();
      cookieStore.delete(SESSION_COOKIE);
      return NextResponse.json({
        success: true,
        message: "Logged out successfully",
      });
    }

    if (action === "login") {
      // Verify password from database
      const isValid = await AuthService.verifyPassword(password);

      if (isValid) {
        const token = generateToken();
        const cookieStore = await cookies();

        cookieStore.set(SESSION_COOKIE, token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: SESSION_DURATION / 1000,
          path: "/",
        });

        return NextResponse.json({
          success: true,
          message: "Login successful",
        });
      } else {
        return NextResponse.json(
          { success: false, message: "Invalid password" },
          { status: 401 }
        );
      }
    }

    return NextResponse.json(
      { success: false, message: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(SESSION_COOKIE);

    if (session?.value) {
      // Check if session is still valid (not invalidated by password change)
      const tokenTimestamp = getTokenTimestamp(session.value);
      const settings = await EventSettingsService.get();
      
      if (settings?.password_changed_at) {
        const passwordChangedAt = new Date(settings.password_changed_at).getTime();
        
        // If token was created before password change, invalidate it
        if (tokenTimestamp < passwordChangedAt) {
          const cookieStore = await cookies();
          cookieStore.delete(SESSION_COOKIE);
          return NextResponse.json({ authenticated: false }, { status: 401 });
        }
      }
      
      return NextResponse.json({ authenticated: true });
    }

    return NextResponse.json({ authenticated: false }, { status: 401 });
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
