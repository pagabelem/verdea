import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/token";

// Première barrière (rapide) ; la vérification complète (compte actif, rôle réel en base)
// est refaite côté serveur dans chaque layout / action.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifyToken(token) : null;

  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  const role = session.role;
  const ok =
    (pathname.startsWith("/president") && role === "CITY_PRESIDENT") ||
    (pathname.startsWith("/admin") && (role === "NATIONAL_MANAGER" || role === "SUPER_ADMIN")) ||
    (pathname.startsWith("/super-admin") && role === "SUPER_ADMIN");
  if (!ok) {
    const home = role === "SUPER_ADMIN" ? "/super-admin/dashboard" : role === "NATIONAL_MANAGER" ? "/admin/dashboard" : "/president/dashboard";
    return NextResponse.redirect(new URL(home, req.url));
  }
  // Transmet le chemin aux layouts (contrôle du profil obligatoire)
  const headers = new Headers(req.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/president/:path*", "/admin/:path*", "/super-admin/:path*"] };
