import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const isAuthPage = req.nextUrl.pathname.startsWith("/login") || 
                     req.nextUrl.pathname.startsWith("/register")
  const isApiAuthRoute = req.nextUrl.pathname.startsWith("/api/auth")

  const response = NextResponse.next()

  // Add security headers
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("X-XSS-Protection", "1; mode=block")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'"
  )

  // Add to response headers:
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "")
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH")
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization")
    response.headers.set("Access-Control-Max-Age", "86400")
  }

  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  if (isAuthPage || isApiAuthRoute) {
    return response
  }

  if (!isLoggedIn) {
    const callbackUrl = req.nextUrl.pathname + req.nextUrl.search
    return NextResponse.redirect(
      new URL(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.url)
    )
  }

  return response
})

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads/.*).*)",
  ],
}
