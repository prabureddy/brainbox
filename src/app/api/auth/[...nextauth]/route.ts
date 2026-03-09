import NextAuth, { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import { isUserAllowed } from "@/lib/firebase-admin";

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || '',
      clientSecret: process.env.GITHUB_SECRET || '',
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    error: '/auth/signin',
  },
  callbacks: {
    async signIn({ user }) {
      const githubUsername = (user.name || '').toLowerCase();
      
      // Check if user is allowed
      const { allowed } = await isUserAllowed(githubUsername);
      
      if (!allowed) {
        return false;
      }
      
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        const githubUsername = (user.name || '').toLowerCase();
        const { allowed, role } = await isUserAllowed(githubUsername);
        token.role = role;
        token.allowed = allowed;
      }
      return token;
    },
    async session({ session, token }: any) {
      session.user.role = token.role;
      session.user.allowed = token.allowed;
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };