import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AuthService } from "@/lib/auth-service";

// Middleware chạy trên mọi request đến admin routes
export async function middleware(request: NextRequest) {
  // Chỉ check admin routes
  if (request.nextUrl.pathname.startsWith("/admin")) {
    // Skip login page
    if (request.nextUrl.pathname === "/admin/login") {
      return NextResponse.next();
    }

    // Get session token from cookie
    const token = request.cookies.get("admin_session")?.value;

    if (!token) {
      // No token - redirect to login
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    // Verify session - này sẽ check password_changed_at
    const isValid = await AuthService.verifySession(token);

    if (!isValid) {
      // Invalid session - clear cookie and redirect to login
      const response = NextResponse.redirect(
        new URL("/admin/login", request.url)
      );
      response.cookies.delete("admin_session");
      return response;
    }
  }

  return NextResponse.next();
}

// Cấu hình middleware chạy trên admin routes
export const config = {
  matcher: "/admin/:path*",
};
