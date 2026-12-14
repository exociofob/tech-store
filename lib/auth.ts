import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { prisma } from "./prisma";
import { normalizeEmail } from "./registration";

const ROLE_REFRESH_MS = 60_000;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findFirst({
          where: { email: { equals: normalizeEmail(credentials.email), mode: "insensitive" } },
          include: { role: true },
        });

        if (!user || !user.password_hash) {
          throw new Error("Invalid credentials");
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password_hash
        );

        if (!isPasswordValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role.name,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.roleCheckedAt = Date.now();
        token.loginAt = Date.now();
        return token;
      }

      // Покупатель изменил имя в профиле — клиент вызывает update() из useSession, имя берём из БД
      if (trigger === "update" && token.id) {
        const fresh = await prisma.user.findUnique({ where: { id: token.id }, select: { name: true } });
        if (fresh) token.name = fresh.name;
        return token;
      }

      // Роль в токене может устареть (админа понизили, пользователя удалили, сменили пароль).
      // Перечитываем её из БД не чаще раза в минуту, чтобы не ходить в базу на каждый запрос.
      // Admin-API и админка дополнительно проверяют роль по БД всегда (lib/admin.ts).
      if (token.id && Date.now() - (token.roleCheckedAt ?? 0) > ROLE_REFRESH_MS) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: { select: { name: true } }, passwordChangedAt: true },
        });
        const passwordChangedAfterLogin =
          !!fresh?.passwordChangedAt && fresh.passwordChangedAt.getTime() > (token.loginAt ?? 0);
        if (!fresh || passwordChangedAfterLogin) {
          // Аккаунт удалён или пароль сменили после входа — сессия больше не авторизует
          delete token.id;
          delete token.role;
        } else {
          token.role = fresh.role.name;
        }
        token.roleCheckedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id;
        session.user.role = token.role ?? "USER";
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
