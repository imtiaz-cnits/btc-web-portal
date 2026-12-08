import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getUserAccessControl } from "@/lib/rbacServer";
import { logActivity } from "@/lib/activityLogger";
import {
  ALL_ADMIN_MENU_KEYS,
  getDefaultMenusForRole,
  normalizeAppRole,
} from "@/lib/rbacConfig";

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
          throw new Error("Email and password are required");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user) {
          throw new Error("No user found with this email");
        }

        // Allow both ADMIN and USER roles to log in
        if (user.role !== "ADMIN" && user.role !== "USER") {
          throw new Error("Access denied. Invalid role.");
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        );
        if (!isPasswordValid) {
          throw new Error("Invalid password");
        }

        let accessRole = normalizeAppRole(null, user.role);
        let allowedMenus = getDefaultMenusForRole(accessRole);
        let isSuperAdmin = false;

        try {
          const access = await getUserAccessControl(user.id, user.role);
          accessRole = access.accessRole;
          allowedMenus = access.allowedMenus;
          isSuperAdmin = access.isSuperAdmin;
        } catch (err) {
          console.error("RBAC access lookup error on authorize:", err);
        }

        await logActivity({
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          userRole: isSuperAdmin ? "SUPER_ADMIN" : accessRole,
          action: "LOGIN",
          module: "Auth & Sessions",
          description: `User "${user.name}" (${user.email}) logged in successfully with role "${isSuperAdmin ? "SUPER_ADMIN" : accessRole}"`,
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          accessRole,
          allowedMenus,
          isSuperAdmin,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.accessRole = (user as any).accessRole;
        token.allowedMenus = (user as any).allowedMenus;
        token.isSuperAdmin = (user as any).isSuperAdmin;
        token.image = (user as any).image;
      }
      if (trigger === "update" && session?.user) {
        token.name = session.user.name;
        token.email = session.user.email;
        token.image = session.user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const userId = token.id as string;
        const fallbackRole = normalizeAppRole(null, token.role as string);
        (session.user as any).id = userId;
        (session.user as any).role = token.role as string;
        (session.user as any).accessRole =
          (token.accessRole as string) || fallbackRole;
        (session.user as any).allowedMenus =
          (token.allowedMenus as string[]) ||
          getDefaultMenusForRole(fallbackRole);
        (session.user as any).isSuperAdmin = Boolean(token.isSuperAdmin);
        session.user.image = token.image as string | null;

        // Live DB sync so role/menu changes made by Super Admin apply immediately
        if (userId) {
          try {
            const dbUser = await prisma.user.findUnique({
              where: { id: userId },
              select: { name: true, email: true, role: true, image: true },
            });

            if (dbUser) {
              const access = await getUserAccessControl(userId, dbUser.role);
              session.user.name = dbUser.name;
              session.user.email = dbUser.email;
              session.user.image = dbUser.image;
              (session.user as any).role = dbUser.role;
              (session.user as any).accessRole = access.accessRole;
              (session.user as any).allowedMenus = access.isSuperAdmin
                ? [...ALL_ADMIN_MENU_KEYS]
                : access.allowedMenus;
              (session.user as any).isSuperAdmin = access.isSuperAdmin;
            } else {
              (session.user as any).accountDeleted = true;
              (session.user as any).allowedMenus = [];
              (session.user as any).isSuperAdmin = false;
            }
          } catch (err) {
            console.error("RBAC session sync error:", err);
          }
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/admin/auth",
    error: "/admin/auth",
  },
  session: {
    strategy: "jwt",
    maxAge: 1 * 24 * 60 * 60, // 1 day
  },
  secret:
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET ||
    "btc-portal-secret-key-12345",
};
