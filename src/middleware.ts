import { NextRequest, NextResponse } from "next/server";
import { validToken } from "./lib/auth-token";
export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin/entrar")) return NextResponse.next();
  if (!(await validToken(request.cookies.get("vsj_admin")?.value, process.env.ADMIN_PASSWORD))) return NextResponse.redirect(new URL("/admin/entrar", request.url));
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*"] };
