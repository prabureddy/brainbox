'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { FileText, Sun, Moon, Plus, Users, UserPlus, UserMinus, LogOut, Shield } from 'lucide-react';

interface User {
  id: string;
  githubUsername: string;
  role: 'admin' | 'user';
  createdAt: string | { _seconds: number } | null;
}

interface Document {
  id: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  fileName: string;
  isCore: boolean;
  content?: string;
}

interface DocumentContent {
  id: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  content: string;
  rawContent: string;
  isCore: boolean;
}

// Helper to format Firebase timestamp
function formatDate(dateValue: string | { _seconds: number } | null | undefined): string {
  if (!dateValue) return 'Unknown';
  
  if (typeof dateValue === 'string') {
    return new Date(dateValue).toLocaleDateString();
  }
  
  if (typeof dateValue === 'object' && '_seconds' in dateValue) {
    return new Date(dateValue._seconds * 1000).toLocaleDateString();
  }
  
  return 'Unknown';
}

export default function AdminPanel() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  
  // Document states
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentContent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'admin' | 'documents'>('admin');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      checkAdmin();
    }
  }, [status, router]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const checkAdmin = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data);
      
      // Get current GitHub username
      const githubUsername = session?.user?.githubUsername?.toLowerCase() || '';
      
      // Check if user is in allowed list
      const currentUser = data.find((u: User) => 
        u.githubUsername === githubUsername
      );
      
      // Allow access if:
      // 1. User is in Firebase AND has admin role
      // 2. OR user matches the FIRST_ADMIN env var (for initial setup)
      const firstAdmin = process.env.NEXT_PUBLIC_FIRST_ADMIN?.toLowerCase();
      const isFirstAdmin = firstAdmin && githubUsername === firstAdmin;
      
      if (!currentUser && !isFirstAdmin) {
        router.push('/');
      }
      // If user exists but is not admin, still redirect (only admins can access)
      else if (currentUser && currentUser.role !== 'admin' && !isFirstAdmin) {
        router.push('/');
      }
    } catch (err) {
      console.error('Error:', err);
      // On error, allow if they're the first admin
      const firstAdmin = process.env.NEXT_PUBLIC_FIRST_ADMIN?.toLowerCase();
      const githubUsername = session?.user?.name?.toLowerCase() || '';
      if (firstAdmin !== githubUsername) {
        router.push('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const addUser = async () => {
    if (!newUsername.trim()) {
      setError('Username is required');
      return;
    }
    
    setAdding(true);
    setError('');
    
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ githubUsername: newUsername, role: newRole }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to add user');
      }
      
      setNewUsername('');
      setNewRole('user');
      fetchUsers();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
    } finally {
      setAdding(false);
    }
  };

  const removeUser = async (userId: string, username: string) => {
    if (!confirm(`Remove ${username} from allowed users?`)) return;
    
    try {
      await fetch(`/api/users?id=${userId}`, { method: 'DELETE' });
      fetchUsers();
    } catch (err) {
      console.error('Error removing user:', err);
    }
  };

  // Document functions
  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocuments(data);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };

  const selectDocument = async (doc: Document) => {
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      setSelectedDoc({ ...data, isCore: doc.isCore });
    } catch (error) {
      console.error('Failed to fetch document:', error);
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const query = searchQuery.toLowerCase();
    return (
      doc.title.toLowerCase().includes(query) ||
      doc.summary.toLowerCase().includes(query) ||
      (doc.content && doc.content.toLowerCase().includes(query))
    );
  });

  if (loading || status === 'loading') {
    return (
      <div className={`min-h-screen flex items-center justify-center ${theme === 'dark' ? 'bg-[#0d1117] text-white' : 'bg-white text-gray-900'}`}>
        Loading...
      </div>
    );
  }

  const themeStyles = theme === 'dark' 
    ? 'bg-[#0d1117] text-white'
    : 'bg-[#ffffff] text-gray-900';
  
  const cardStyles = theme === 'dark'
    ? 'bg-[#161b22] border-[#30363d]'
    : 'bg-white border-gray-200';
  
  const inputStyles = theme === 'dark'
    ? 'bg-[#0d1117] border-[#30363d] text-white placeholder-[#8b949e]'
    : 'bg-gray-50 border-gray-300 text-gray-900';

  return (
    <div className={`min-h-screen ${themeStyles}`}>
      {/* Header */}
      <header className={`border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'} p-4`}>
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-[#58a6ff]" />
            <h1 className="text-xl font-bold">BrainBox Admin</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={() => router.push('/')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg ${theme === 'dark' ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
            >
              <LogOut className="w-4 h-4" />
              Exit Admin
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className={`border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
        <div className="max-w-6xl mx-auto flex">
          <button
            onClick={() => setActiveTab('admin')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'admin'
                ? 'text-[#58a6ff] border-b-2 border-[#58a6ff]'
                : theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            User Management
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === 'documents'
                ? 'text-[#58a6ff] border-b-2 border-[#58a6ff]'
                : theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Documents
          </button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto p-6">
        {activeTab === 'admin' ? (
          <div className="space-y-6">
            {/* Add User Form */}
            <div className={`p-6 rounded-xl border ${cardStyles}`}>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                Add New User
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="GitHub username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className={`flex-1 px-4 py-2 rounded-lg border ${inputStyles}`}
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'admin' | 'user')}
                  className={`px-4 py-2 rounded-lg border ${inputStyles}`}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={addUser}
                  disabled={adding}
                  className="flex items-center gap-2 px-6 py-2 bg-[#58a6ff] text-white rounded-lg hover:bg-[#4090e0] disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  {adding ? 'Adding...' : 'Add User'}
                </button>
              </div>
              {error && (
                <p className="text-red-400 text-sm mt-2">{error}</p>
              )}
            </div>

            {/* Users List */}
            <div className={`p-6 rounded-xl border ${cardStyles}`}>
              <h2 className="text-lg font-semibold mb-4">Allowed Users ({users.length})</h2>
              <div className="space-y-2">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className={`flex items-center justify-between p-4 rounded-lg ${
                      theme === 'dark' ? 'bg-[#0d1117]' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        user.role === 'admin' ? 'bg-[#58a6ff]' : 'bg-gray-400'
                      }`}>
                        {user.role === 'admin' ? (
                          <Shield className="w-5 h-5 text-white" />
                        ) : (
                          <span className="text-white font-bold">{user.githubUsername[0].toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{user.githubUsername}</p>
                        <p className={`text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
                          {user.role === 'admin' ? 'Admin' : 'User'} • Added {formatDate(user.createdAt)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeUser(user.id, user.githubUsername)}
                      className={`p-2 rounded-lg ${
                        theme === 'dark' 
                          ? 'text-[#8b949e] hover:text-red-400 hover:bg-[#161b22]' 
                          : 'text-gray-400 hover:text-red-500 hover:bg-gray-100'
                      }`}
                    >
                      <UserMinus className="w-5 h-5" />
                    </button>
                  </div>
                ))}
                {users.length === 0 && (
                  <p className={`text-center py-8 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
                    No users added yet
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          // Documents Tab - Simple view
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full px-4 py-2 rounded-lg border ${inputStyles}`}
            />
            <div className="grid gap-2">
              {filteredDocuments.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => selectDocument(doc)}
                  className={`p-4 text-left rounded-lg border ${cardStyles} ${
                    theme === 'dark' ? 'hover:bg-[#161b22]' : 'hover:bg-gray-50'
                  }`}
                >
                  <h3 className="font-medium">{doc.title}</h3>
                  <p className={`text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
                    {doc.summary || 'No summary'} • {new Date(doc.date).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}