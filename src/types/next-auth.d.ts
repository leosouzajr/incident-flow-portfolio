import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      schoolId: string | null;
    };
  }
  interface User {
    schoolId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    schoolId?: string | null;
  }
}
