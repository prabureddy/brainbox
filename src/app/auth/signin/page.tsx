'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { FolderOpen, Github } from 'lucide-react';

export default function SignIn() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  
  const themeStyles = theme === 'dark' ? 'bg-[#0d1117] text-white' : 'bg-[#ffffff] text-gray-900';
  
  return (
    <div className={`min-h-screen flex items-center justify-center ${themeStyles} transition-colors`}>
      <div className={`max-w-md w-full mx-4 p-8 rounded-xl border ${theme === 'dark' ? 'border-[#30363d] bg-[#161b22]' : 'border-gray-200 bg-white'}`}>
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <FolderOpen className="w-12 h-12 text-[#58a6ff]" />
          </div>
          <h1 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>2nd Brain</h1>
          <p className={`text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
            Sign in to access your knowledge base
          </p>
        </div>
        
        <button
          onClick={() => signIn('github', { callbackUrl: '/' })}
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
      </div>
    </div>
  );
}