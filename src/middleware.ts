import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "ceashyr_session";
const TOKEN_FORMAT = /^[a-f0-9]{64}$/i;

export function middleware(request: NextRequest) {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken && TOKEN_FORMAT.test(rawToken)) {
    return NextResponse.next();
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.search = "";
  loginUrl.searchParams.set("next", nextPath);

  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/ketua/:path*",
    "/produk/:path*",
    "/kasir/:path*",
    "/barang-masuk/:path*",
    "/utang/:path*",
    "/laporan/:path*",
    "/pengaturan/:path*",
  ],
};
