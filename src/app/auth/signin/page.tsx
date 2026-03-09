'use client';

import { signIn, useSession, signOut } from 'next-auth/react';
import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FolderOpen, Github, AlertCircle } from 'lucide-react';

function SignInContent() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const [theme] = useState<'dark' | 'light'>('dark');
  
  const error = searchParams?.get('error');
  
  const themeStyles = theme === 'dark' ? 'bg-[#0d1117] text-white' : 'bg-[#ffffff] text-gray-900';
  
  // If already signed in, show access denied or redirect
  if (session) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${themeStyles} transition-colors`}>
        <div className={`max-w-md w-full mx-4 p-8 rounded-xl border ${theme === 'dark' ? 'border-[#30363d] bg-[#161b22]' : 'border-gray-200 bg-white'}`}>
          <div className="text-center mb-6">
            <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-400" />
            <h2 className="text-xl font-bold mb-2">Access Denied</h2>
            <p className={theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}>
              You are not authorized to access BrainBox. Please contact the administrator.
            </p>
            <p className={`text-sm mt-4 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
              Signed in as: {session.user?.name}
            </p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/auth/signin' })}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className={`min-h-screen flex items-center justify-center ${themeStyles} transition-colors`}>
      <div className={`max-w-md w-full mx-4 p-8 rounded-xl border ${theme === 'dark' ? 'border-[#30363d] bg-[#161b22]' : 'border-gray-200 bg-white'}`}>
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <FolderOpen className="w-12 h-12 text-[#58a6ff]" />
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>BrainBox</h1>
          <p className={theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}>
            Sign in to access your knowledge base
          </p>
        </div>
        
        <button
          onClick={() => signIn('github', { callbackUrl: `${window.location.origin}/` })}
          className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
            theme === 'dark' 
              ? 'bg-[#238636] hover:bg-[#2ea043] text-white' 
              : 'bg-gray-900 hover:bg-gray-800 text-white'
          }`}
        >
          <Github className="w-5 h-5" />
          Sign in with GitHub
        </button>
        
        <p className={`text-xs text-center mt-6 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`}>
          Only authorized users can access this application
        </p>
        
        {error && (
          <div className={`mt-4 p-3 rounded-lg ${theme === 'dark' ? 'bg-red-900/30 text-red-400' : 'bg-red-50 text-red-600'}`}>
            <p className="text-sm">{error === 'AccessDenied' ? 'Access denied. You are not authorized to access BrainBox.' : error}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0d1117] text-white flex items-center justify-center">Loading...</div>}>
      <SignInContent />
    </Suspense>
  );
}