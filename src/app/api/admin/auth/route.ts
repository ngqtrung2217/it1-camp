import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AuthService as SupabaseAuthService } from "@/lib/supabase-service";
import { AuthService } from "@/lib/auth-service";

const SESSION_COOKIE = "admin_session";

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
      const isValid = await SupabaseAuthService.verifyPassword(password);

      if (isValid) {
        // Create new session with timestamp
        const token = await AuthService.createSession();
        const cookieStore = await cookies();

        cookieStore.set(SESSION_COOKIE, token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 24 * 60 * 60, // 24 hours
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
      // Verify session - check expiration và password_changed_at
      const isValid = await AuthService.verifySession(session.value);
      
      if (!isValid) {
        // Invalid session - clear cookie
        cookieStore.delete(SESSION_COOKIE);
        return NextResponse.json({ authenticated: false }, { status: 401 });
      }
      
      return NextResponse.json({ authenticated: true });
    }

    return NextResponse.json({ authenticated: false }, { status: 401 });
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
