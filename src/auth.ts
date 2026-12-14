import NextAuth, { type Session, type User } from "next-auth";
import type { JWT } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const authOptions = {
  providers: [
    Credentials({
      credentials: {
        phone: { label: "Phone", type: "text" },
        code: { label: "OTP Code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.phone || !credentials?.code) {
          return null;
        }

        try {
          const url = `${API_URL}/api/auth/verify-otp`;

          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              phone: credentials.phone,
              code: credentials.code,
            }),
          });

          const json = await res.json();

          if (!res.ok || !json.success) {
            return null;
          }

          const { token, refreshToken, isProfileComplete, isBranchAdmin, user } =
            json.data;

          return {
            id: user.id,
            name: user.name,
            phone: user.phone,
            role: isBranchAdmin ? "admin" : "super_admin",
            isBranchAdmin,
            accessToken: token,
            refreshToken,
            isProfileComplete,
          };
        } catch (err) {
          console.error("Login request failed:", err);
          return null;
        }
      },
    }),
  ],

  session: { strategy: "jwt" as const },

  pages: {
    signIn: "/ar/login",
    error: "/ar/login", // ← بدل /api/auth/error نرجع للـ login
  },

  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: User }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.phone = user.phone;
        token.role = user.role;
        token.isBranchAdmin = user.isBranchAdmin;
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.isProfileComplete = user.isProfileComplete;
      }
      return token;
    },

    async session({ session, token }: { session: Session; token: JWT }) {
      session.user = {
        id: token.id,
        name: token.name,
        phone: token.phone,
        role: token.role,
        isBranchAdmin: token.isBranchAdmin,
      };
      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.isProfileComplete = token.isProfileComplete;
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};

export const { handlers, signIn, signOut, auth } = NextAuth(authOptions);
