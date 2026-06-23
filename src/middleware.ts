import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export { auth as middleware };

export const config = {
  matcher: ["/((?!api/auth|api/webauthn/authenticate|login|_next/static|_next/image|favicon.ico|sw\\.js|workbox-.*\\.js|icons/|manifest\\.webmanifest|.*\\.svg|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.ico|.*\\.webp).*)"],
};
