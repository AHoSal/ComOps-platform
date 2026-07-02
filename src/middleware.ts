import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const isLoggedIn = !!req.auth
  const isAuthPage = req.nextUrl.pathname.startsWith("/login") || 
                     req.nextUrl.pathname.startsWith("/register")
  const isApiAuthRoute = req.nextUrl.pathname.startsWith("/api/auth")

  // If logged in and trying to access auth pages, redirect to dashboard
  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  // Allow auth pages and API auth routes without authentication
  if (isAuthPage || isApiAuthRoute) {
    return NextResponse.next()
  }

  // Protect all other routes
  if (!isLoggedIn) {
    const callbackUrl = req.nextUrl.pathname + req.nextUrl.search
    return NextResponse.redirect(
      new URL(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.url)
    )
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads/.*).*)",
  ],
}