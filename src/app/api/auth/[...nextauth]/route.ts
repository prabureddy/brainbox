import NextAuth, { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import { isUserAllowed } from "@/lib/firebase-admin";
import { DefaultSession } from "next-auth";

// GitHub profile type
interface GitHubProfile {
  login?: string;
  [key: string]: unknown;
}

// Extend the built-in session types
declare module "next-auth" {
  interface Session {
    user: {
      role?: string;
      githubUsername?: string;
      allowed?: boolean;
    } & DefaultSession["user"]
  }
  
  interface User {
    role?: string;
    allowed?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    githubUsername?: string;
    allowed?: boolean;
  }
}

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
    async signIn({ user, account, profile }) {
      // Get GitHub username from profile (profile.login is the GitHub username)
      // Fallback to user.name or email if profile is not available
      const ghProfile = profile as GitHubProfile | null;
      const githubUsername = (
        ghProfile?.login?.toLowerCase() ||
        user.name?.toLowerCase() || 
        user.email?.split('@')[0].toLowerCase() || 
        ''
      ).trim();
      
      console.log('Sign in attempt for:', githubUsername, { hasProfile: !!profile, hasAccount: !!account });
      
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
    async jwt({ token, user, profile }) {
      if (user) {
        const ghProfile = profile as GitHubProfile | null;
        const githubUsername = (
          ghProfile?.login?.toLowerCase() ||
          user.name?.toLowerCase() || 
          user.email?.split('@')[0].toLowerCase() || 
          ''
        ).trim();
        const { allowed, role } = await isUserAllowed(githubUsername);
        token.role = role;
        token.githubUsername = githubUsername;
        token.allowed = allowed;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.role = token.role;
      session.user.githubUsername = token.githubUsername;
      session.user.allowed = token.allowed;
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };