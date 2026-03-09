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
      // Get username - try multiple sources
      const githubUsername = (
        user.name?.toLowerCase() || 
        user.email?.split('@')[0].toLowerCase() || 
        ''
      ).trim();
      
      console.log('Sign in attempt for:', githubUsername);
      
      // Allow FIRST_ADMIN to always sign in (for initial setup)
      const firstAdmin = process.env.NEXT_PUBLIC_FIRST_ADMIN?.toLowerCase();
      if (firstAdmin && githubUsername === firstAdmin) {
        console.log('Allowing first admin:', firstAdmin);
        return true;
      }
      
      // Check if user is allowed in Firebase
      try {
        const { allowed } = await isUserAllowed(githubUsername);
        
        if (!allowed) {
          console.log('User not allowed:', githubUsername);
          return false;
        }
        
        return true;
      } catch (error) {
        console.error('Error checking user:', error);
        // If Firebase is down, allow first admin as fallback
        if (firstAdmin && githubUsername === firstAdmin) {
          return true;
        }
        return false;
      }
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