import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
  }

  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
    /** Когда роль последний раз сверялась с БД (ms) */
    roleCheckedAt?: number;
    /** Когда пользователь вошёл (ms): сессии, начатые до смены пароля, завершаются */
    loginAt?: number;
  }
}
