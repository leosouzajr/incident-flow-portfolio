import type { NextAuthConfig } from "next-auth";

export const authConfig: NextAuthConfig = {
  trustHost: true,
  providers: [],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request }) {
      if (!auth?.user) return false;

      const path = request.nextUrl.pathname;
      const isSetupPath = path.startsWith("/setup");
      const isApiPath = path.startsWith("/api");

      if (!isApiPath && !auth.user.schoolId && !isSetupPath) {
        return Response.redirect(new URL("/setup/escola", request.url));
      }

      if (auth.user.schoolId && isSetupPath) {
        return Response.redirect(new URL("/", request.url));
      }

      return true;
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.schoolId = user.schoolId ?? null;
      }
      if (trigger === "update" && session?.schoolId !== undefined) {
        token.schoolId = session.schoolId as string | null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.schoolId = token.schoolId ?? null;
      }
      return session;
    },
  },
};
