import { NextResponse } from "next/server";

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("testit_session")?.value;
  const demo = request.cookies.get("testit_demo")?.value === "1";
  const role = request.cookies.get("testit_role")?.value;

  const protectedPath = [
    "/dashboard",
    "/profile",
    "/interview",
    "/results",
    "/recruiter",
  ].some((path) => pathname.startsWith(path));

  if (protectedPath && !session && !demo) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Keep candidate vs recruiter portals cleanly separated when a role cookie is set
  if (pathname.startsWith("/recruiter") && role === "candidate" && !demo) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/interview/:path*",
    "/results/:path*",
    "/recruiter/:path*",
  ],
};
