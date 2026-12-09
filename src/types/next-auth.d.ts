import type { DefaultSession } from "next-auth";
import type { StaffRole } from "@/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: StaffRole;
      staffUpdatedAt: string;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    email: string;
    name: string;
    role: StaffRole;
    staffUpdatedAt: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: StaffRole;
    staffUpdatedAt: string;
  }
}
