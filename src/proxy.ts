import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

import { getAuthMode, PROFILE_COOKIE } from "@/lib/auth-mode";

// Contrôle optimiste (présence du cookie). L'autorisation réelle est dans src/lib/session.ts.
export function proxy(request: NextRequest) {
  if (getAuthMode() === "profil") {
    if (!request.cookies.has(PROFILE_COOKIE)) return NextResponse.redirect(new URL("/profil", request.url));
    return NextResponse.next();
  }
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/accueil", "/accord-parental", "/equipe/:path*", "/ressenti/:path*", "/reglages", "/sante/:path*", "/calendrier/:path*", "/convocations/:path*", "/stats/:path*", "/saisie/:path*", "/groupe", "/conseils/:path*", "/systemes/:path*", "/video/:path*", "/compte/:path*", "/choisir-equipe", "/consentement-ressenti"],
};
