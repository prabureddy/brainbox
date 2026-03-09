'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { FileText, FolderOpen, Calendar, Tag, Search, X, Sun, Moon, Trash2, Plus, Save, Eye, Menu, ChevronLeft, Shield, LogOut, Sparkles, Zap } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { remark } from 'remark';
import html from 'remark-html';

interface Document {
  id: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  fileName: string;
  isCore: boolean;
  content?: string;
  source?: string;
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

export default function DocumentList() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'core' | 'created' | 'journal'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // Create new document states
  const [isCreating, setIsCreating] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocTags, setNewDocTags] = useState('');
  const [newDocSummary, setNewDocSummary] = useState('');
  const [newDocContent, setNewDocContent] = useState('');
  const [newDocFormat, setNewDocFormat] = useState<'markdown' | 'text'>('markdown');
  const [previewHtml, setPreviewHtml] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { data: session } = useSession();
  const [isAdmin, setIsAdmin] = useState(false);

  // AI Summarization state
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [summaryType, setSummaryType] = useState<'ai' | 'extractive' | null>(null);

  // Quick capture modal state
  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [quickContent, setQuickContent] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTags, setQuickTags] = useState('');
  const [isQuickSaving, setIsQuickSaving] = useState(false);
  const [autoTag, setAutoTag] = useState(true);

  // Check if user is admin
  useEffect(() => {
    if (session?.user?.name) {
      // For now, we'll add a simple check - you can make this more robust
      fetch('/api/users')
        .then(res => res.json())
        .then(users => {
          const currentUser = users.find((u: any) => 
            u.githubUsername === session.user?.name?.toLowerCase()
          );
          setIsAdmin(currentUser?.role === 'admin');
        })
        .catch(() => setIsAdmin(false));
    }
  }, [session]);

  // Mobile state
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    fetchDocuments();
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const checkMobile = () => {
    setIsMobile(window.innerWidth < 768);
  };

  useEffect(() => {
    const generatePreview = async () => {
      if (!newDocContent) {
        setPreviewHtml('');
        return;
      }
      
      if (newDocFormat === 'markdown') {
        try {
          const processed = await remark().use(html).process(newDocContent);
          setPreviewHtml(processed.toString());
        } catch {
          setPreviewHtml(`<pre>${newDocContent}</pre>`);
        }
      } else {
        setPreviewHtml(`<pre style="white-space: pre-wrap; font-family: inherit;">${newDocContent}</pre>`);
      }
    };
    
    generatePreview();
  }, [newDocContent, newDocFormat]);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      const data = await res.json();
      setDocuments(data);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectDocument = async (doc: Document) => {
    try {
      const res = await fetch(`/api/documents/${doc.id}`);
      const data = await res.json();
      setSelectedDoc({ ...data, isCore: doc.isCore });
      setIsCreating(false);
      if (isMobile) setSidebarOpen(false);
    } catch (error) {
      console.error('Failed to fetch document:', error);
    }
  };

  const closeDocument = () => {
    setSelectedDoc(null);
    setIsCreating(false);
    if (isMobile) setSidebarOpen(true);
  };

  const deleteDocument = async (doc: Document) => {
    if (doc.isCore) {
      alert('Cannot delete core files!');
      return;
    }
    
    if (!confirm(`Delete "${doc.title}"?`)) return;
    
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchDocuments();
        if (selectedDoc?.id === doc.id) {
          setSelectedDoc(null);
        }
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  // AI Summarize document
  const summarizeDocument = async (content: string) => {
    setIsSummarizing(true);
    setAiSummary(null);
    setSummaryType(null);
    
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, useAI: true })
      });
      
      const data = await res.json();
      if (data.summary) {
        setAiSummary(data.summary);
        setSummaryType(data.summaryType);
      } else {
        alert(data.error || 'Failed to summarize');
      }
    } catch (error) {
      console.error('Summarize error:', error);
      alert('Failed to summarize document');
    } finally {
      setIsSummarizing(false);
    }
  };

  // Quick capture - save note fast
  const quickCapture = async () => {
    if (!quickContent.trim()) {
      alert('Please enter some content');
      return;
    }
    
    setIsQuickSaving(true);
    
    try {
      const res = await fetch('/api/quick-capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: quickContent,
          title: quickTitle || undefined,
          tags: quickTags ? quickTags.split(',').map(t => t.trim()).filter(Boolean) : undefined,
          autoTag
        })
      });
      
      const data = await res.json();
      if (data.success) {
        fetchDocuments();
        setShowQuickCapture(false);
        setQuickContent('');
        setQuickTitle('');
        setQuickTags('');
        alert(`Saved as "${data.id}" with tags: ${data.tags.join(', ') || 'none'}`);
      } else {
        alert(data.error || 'Failed to save note');
      }
    } catch (error) {
      console.error('Quick capture error:', error);
      alert('Failed to save note');
    } finally {
      setIsQuickSaving(false);
    }
  };

  const createNewDocument = async () => {
    if (!newDocTitle.trim()) {
      alert('Please enter a title');
      return;
    }
    
    setIsSaving(true);
    
    try {
      const id = newDocTitle.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const tags = newDocTags.split(',').map(t => t.trim()).filter(Boolean);
      const date = new Date().toISOString().split('T')[0];
      
      let fullContent = '';
      if (newDocFormat === 'markdown') {
        fullContent = `---
title: "${newDocTitle}"
date: "${date}"
tags: [${tags.map(t => `"${t}"`).join(', ')}]
summary: "${newDocSummary}"
---

${newDocContent}`;
      } else {
        fullContent = newDocContent;
      }
      
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, content: fullContent })
      });
      
      if (res.ok) {
        fetchDocuments();
        setIsCreating(false);
        resetNewDocForm();
      }
    } catch (error) {
      console.error('Failed to create document:', error);
      alert('Failed to create document');
    } finally {
      setIsSaving(false);
    }
  };

  const resetNewDocForm = () => {
    setNewDocTitle('');
    setNewDocTags('');
    setNewDocSummary('');
    setNewDocContent('');
    setNewDocFormat('markdown');
    setPreviewHtml('');
  };

  const startCreating = () => {
    setIsCreating(true);
    setSelectedDoc(null);
    resetNewDocForm();
    if (isMobile) setSidebarOpen(false);
  };

  const cancelCreating = () => {
    setIsCreating(false);
    resetNewDocForm();
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const goBack = () => {
    setSidebarOpen(true);
    setSelectedDoc(null);
    setIsCreating(false);
  };

  // Get all unique tags
  const allTags = Array.from(new Set(documents.flatMap(doc => doc.tags)));

  // Filter documents - NOW SEARCHES CONTENT TOO!
  const filteredDocuments = documents.filter((doc) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      doc.title.toLowerCase().includes(query) ||
      doc.summary.toLowerCase().includes(query) ||
      doc.tags.some(tag => tag.toLowerCase().includes(query)) ||
      (doc.content && doc.content.toLowerCase().includes(query));
    
    const matchesTag = selectedTags.length === 0 || 
      selectedTags.some(tag => doc.tags.includes(tag));
    
    let matchesTab = true;
    if (activeTab === 'core') {
      matchesTab = doc.isCore;
    } else if (activeTab === 'created') {
      matchesTab = doc.source === 'created';
    } else if (activeTab === 'journal') {
      matchesTab = doc.source === 'journal';
    }
    
    return matchesSearch && matchesTag && matchesTab;
  });

  const themeStyles = theme === 'dark' 
    ? 'bg-[#0d1117] text-white'
    : 'bg-[#ffffff] text-gray-900';
  
  const sidebarStyles = theme === 'dark'
    ? 'bg-[#0d1117] border-[#30363d]'
    : 'bg-white border-gray-200';
  
  const inputStyles = theme === 'dark'
    ? 'bg-[#161b22] border-[#30363d] text-white placeholder-[#8b949e] focus:border-[#58a6ff]'
    : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500';
  
  const cardStyles = theme === 'dark'
    ? 'hover:bg-[#161b22] border-transparent'
    : 'hover:bg-gray-50 border-transparent';
  
  const selectedCardStyles = theme === 'dark'
    ? 'bg-[#161b22] border-[#30363d]'
    : 'bg-gray-50 border-gray-300';

  // Mobile: Show sidebar or main content
  const showMainContent = isMobile ? !sidebarOpen : true;

  return (
    <div className={`flex h-screen ${themeStyles} transition-colors overflow-hidden`}>
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-80' : 'w-0'} ${isMobile ? 'absolute inset-y-0 left-0 z-50' : ''} border-r ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'} ${sidebarStyles} flex flex-col transition-all overflow-hidden`}>
        {/* Header */}
        <div className={`p-4 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-[#58a6ff]" />
              <h1 className="text-lg font-semibold">BrainBox</h1>
            </div>
            <div className="flex items-center gap-1">
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark' 
                      ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' 
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  title="Admin Panel"
                >
                  <Shield className="w-4 h-4" />
                </Link>
              )}
              <button
                onClick={startCreating}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' 
                    ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title="Create new document"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' 
                    ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={() => signOut({ callbackUrl: '/auth/signin' })}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' 
                    ? 'text-[#8b949e] hover:text-red-400 hover:bg-[#161b22]' 
                    : 'text-gray-500 hover:text-red-500 hover:bg-gray-100'
                }`}
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-lg pl-9 pr-3 py-2 text-sm border ${inputStyles}`}
            />
          </div>
        </div>

        {/* Tag Filters */}
        {allTags.length > 0 && (
          <div className={`p-3 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
            <div className="flex flex-wrap gap-1">
              {allTags.slice(0, 8).map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-2 py-0.5 text-xs rounded-md transition-colors ${
                    selectedTags.includes(tag)
                      ? 'bg-[#58a6ff] text-white'
                      : theme === 'dark'
                        ? 'bg-[#161b22] text-[#8b949e] border border-[#30363d] hover:text-white'
                        : 'bg-gray-100 text-gray-600 border border-gray-200 hover:text-gray-900'
                  }`}
                >
                  #{tag}
                </button>
              ))}
              {selectedTags.length > 0 && (
                <button
                  onClick={() => setSelectedTags([])}
                  className="px-2 py-0.5 text-xs text-red-400 hover:text-red-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tabs - FIXED for light theme */}
        <div className={`flex items-center justify-between border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
          <div className="flex">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 px-2 py-2 text-xs font-medium transition-colors ${
                activeTab === 'all'
                  ? 'text-white bg-[#58a6ff]'
                  : theme === 'dark' ? 'text-[#8b949e] hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              All ({documents.length})
            </button>
            <button
              onClick={() => setActiveTab('core')}
              className={`flex-1 px-2 py-2 text-xs font-medium transition-colors ${
                activeTab === 'core'
                  ? 'text-white bg-[#58a6ff]'
                  : theme === 'dark' ? 'text-[#8b949e] hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Core ({documents.filter(d => d.isCore).length})
            </button>
            <button
              onClick={() => setActiveTab('journal')}
              className={`flex-1 px-2 py-2 text-xs font-medium transition-colors ${
                activeTab === 'journal'
                  ? 'text-white bg-[#58a6ff]'
                  : theme === 'dark' ? 'text-[#8b949e] hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Journal ({documents.filter(d => d.source === 'journal').length})
            </button>
            <button
              onClick={() => setActiveTab('created')}
              className={`flex-1 px-2 py-2 text-xs font-medium transition-colors ${
                activeTab === 'created'
                  ? 'text-white bg-[#58a6ff]'
                  : theme === 'dark' ? 'text-[#8b949e] hover:text-white' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Created ({documents.filter(d => d.source === 'created').length})
            </button>
          </div>
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className={`p-4 text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>Loading...</div>
          ) : filteredDocuments.length === 0 ? (
            <div className={`p-4 text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>No documents found</div>
          ) : (
            filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className={`flex items-center justify-between px-3 py-2 rounded-lg mb-1 transition-colors cursor-pointer ${
                  selectedDoc?.id === doc.id ? selectedCardStyles : cardStyles
                }`}
              >
                <button
                  onClick={() => selectDocument(doc)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <FileText className={`w-4 h-4 flex-shrink-0 ${selectedDoc?.id === doc.id ? 'text-[#58a6ff]' : theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`} />
                    <span className={`text-sm truncate ${selectedDoc?.id === doc.id ? (theme === 'dark' ? 'text-white' : 'text-gray-900') : theme === 'dark' ? 'text-[#c9d1d9]' : 'text-gray-700'}`}>
                      {doc.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 ml-6">
                    <span className={`text-xs ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`}>
                      {format(new Date(doc.date), 'MMM d')}
                    </span>
                    {doc.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className={`text-xs ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`}>
                        #{tag}
                      </span>
                    ))}
                    {doc.isCore && (
                      <span className={`text-xs px-1.5 py-0.5 rounded ${theme === 'dark' ? 'bg-[#30363d] text-[#8b949e]' : 'bg-gray-200 text-gray-500'}`}>
                        Core
                      </span>
                    )}
                  </div>
                </button>
                {!doc.isCore && (
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteDocument(doc); }}
                    className={`p-1.5 rounded transition-colors ${
                      theme === 'dark' 
                        ? 'text-[#8b949e] hover:text-red-400 hover:bg-[#161b22]' 
                        : 'text-gray-400 hover:text-red-500 hover:bg-gray-100'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 overflow-hidden flex flex-col ${showMainContent ? 'block' : 'hidden md:block'}`}>
        {/* Mobile Header */}
        {isMobile && (selectedDoc || isCreating) && (
          <div className={`p-3 border-b ${theme === 'dark' ? 'border-[#30363d] bg-[#0d1117]' : 'border-gray-200 bg-white'} flex items-center gap-2`}>
            <button onClick={goBack} className={`p-1 rounded ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium">Back</span>
          </div>
        )}

        {isCreating ? (
          // Create new document view
          <div className="h-full flex flex-col">
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'} ${theme === 'dark' ? 'bg-[#0d1117]' : 'bg-white'}`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Create New Document</h2>
                <button
                  onClick={cancelCreating}
                  className={`p-2 rounded-lg transition-colors ${
                    theme === 'dark' 
                      ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' 
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              {/* Editor */}
              <div className="flex-1 flex flex-col overflow-hidden p-4">
                <div className="flex gap-2 mb-3 flex-col sm:flex-row">
                  <input
                    type="text"
                    placeholder="Document title..."
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    className={`flex-1 rounded-lg px-3 py-2 text-sm border ${inputStyles}`}
                  />
                  <select
                    value={newDocFormat}
                    onChange={(e) => setNewDocFormat(e.target.value as 'markdown' | 'text')}
                    className={`rounded-lg px-3 py-2 text-sm border ${inputStyles} sm:w-32`}
                  >
                    <option value="markdown">Markdown</option>
                    <option value="text">Plain Text</option>
                  </select>
                </div>
                
                <div className="flex gap-2 mb-3 flex-col sm:flex-row">
                  <input
                    type="text"
                    placeholder="Tags (comma separated)..."
                    value={newDocTags}
                    onChange={(e) => setNewDocTags(e.target.value)}
                    className={`flex-1 rounded-lg px-3 py-2 text-sm border ${inputStyles}`}
                  />
                  <input
                    type="text"
                    placeholder="Summary..."
                    value={newDocSummary}
                    onChange={(e) => setNewDocSummary(e.target.value)}
                    className={`flex-1 rounded-lg px-3 py-2 text-sm border ${inputStyles}`}
                  />
                </div>
                
                <textarea
                  placeholder={newDocFormat === 'markdown' ? 'Write your markdown content here...' : 'Write your content here...'}
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm border resize-none ${inputStyles} font-mono min-h-[200px]`}
                />
                
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={createNewDocument}
                    disabled={isSaving || !newDocTitle.trim()}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isSaving || !newDocTitle.trim()
                        ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        : 'bg-[#58a6ff] text-white hover:bg-[#4090e0]'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    {isSaving ? 'Saving...' : 'Save Document'}
                  </button>
                </div>
              </div>
              
              {/* Preview Panel - hidden on mobile */}
              <div className={`hidden lg:flex w-full xl:w-1/2 border-l ${theme === 'dark' ? 'border-[#30363d] bg-[#0d1117]' : 'border-gray-200 bg-white'} flex-col`}>
                <div className={`p-3 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
                  <div className="flex items-center gap-2">
                    <Eye className={`w-4 h-4 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`} />
                    <span className={`text-sm font-medium ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>Preview</span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  {previewHtml ? (
                    <article 
                      className={`prose max-w-none ${
                        theme === 'dark' 
                          ? 'prose-invert prose-headings:text-white prose-p:text-[#c9d1d9] prose-a:text-[#58a6ff] prose-strong:text-white prose-code:text-[#ff7b72] prose-code:bg-[#161b22] prose-code:px-1 prose-code:rounded prose-pre:bg-[#161b22] prose-pre:border prose-pre:border-[#30363d] prose-li:text-[#c9d1d9]'
                          : 'prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-500 prose-strong:text-gray-900 prose-code:text-pink-600 prose-code:bg-pink-50 prose-code:px-1 prose-code:rounded prose-pre:bg-gray-50 prose-pre:border prose-pre:border-gray-200 prose-li:text-gray-700'
                      }`}
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                  ) : (
                    <p className={`text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`}>
                      Start typing to see preview...
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : selectedDoc ? (
          // View document
          <div className="h-full flex flex-col">
            <div className={`p-6 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'} ${theme === 'dark' ? 'bg-[#0d1117]' : 'bg-white'}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className={`flex items-center gap-2 text-sm mb-2 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>
                    <Calendar className="w-4 h-4" />
                    <span>{format(new Date(selectedDoc.date), 'MMMM d, yyyy')}</span>
                  </div>
                  <h2 className={`text-2xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{selectedDoc.title}</h2>
                  {selectedDoc.summary && (
                    <p className={`mb-3 ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'}`}>{selectedDoc.summary}</p>
                  )}
                  {selectedDoc.tags.length > 0 && (
                    <div className="flex gap-2 flex-wrap">
                      {selectedDoc.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs ${
                            theme === 'dark' 
                              ? 'bg-[#161b22] border border-[#30363d] text-[#8b949e]' 
                              : 'bg-gray-100 border border-gray-200 text-gray-600'
                          }`}
                        >
                          <Tag className="w-3 h-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={closeDocument}
                  className={`p-2 rounded-lg transition-colors ${isMobile ? 'hidden' : ''} ${
                    theme === 'dark' 
                      ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]' 
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* AI Summarize Button */}
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => selectedDoc && summarizeDocument(selectedDoc.rawContent || selectedDoc.content.replace(/<[^>]*>/g, ''))}
                  disabled={isSummarizing}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isSummarizing
                      ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                      : theme === 'dark'
                        ? 'bg-[#238636] hover:bg-[#2ea043] text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {isSummarizing ? 'Summarizing...' : 'AI Summary'}
                </button>
                
                {/* Quick Capture Button */}
                <button
                  onClick={() => setShowQuickCapture(true)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-[#161b22] hover:bg-[#30363d] text-[#c9d1d9] border border-[#30363d]'
                      : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-300'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  Quick Note
                </button>
              </div>
              
              {/* AI Summary Display */}
              {aiSummary && (
                <div className={`mt-4 p-4 rounded-lg border ${
                  theme === 'dark' 
                    ? 'bg-[#161b22] border-[#30363d]' 
                    : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-[#58a6ff]" />
                    <span className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      AI Summary {summaryType === 'ai' ? '(AI)' : '(Extractive)'}
                    </span>
                  </div>
                  <p className={`text-sm ${theme === 'dark' ? 'text-[#c9d1d9]' : 'text-gray-700'}`}>
                    {aiSummary}
                  </p>
                  <button
                    onClick={() => setAiSummary(null)}
                    className={`mt-2 text-xs ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-500'} hover:underline`}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <article 
                className={`prose max-w-none ${
                  theme === 'dark' 
                    ? 'prose-invert prose-headings:text-white prose-p:text-[#c9d1d9] prose-a:text-[#58a6ff] prose-strong:text-white prose-code:text-[#ff7b72] prose-code:bg-[#161b22] prose-code:px-1 prose-code:rounded prose-pre:bg-[#161b22] prose-pre:border prose-pre:border-[#30363d] prose-li:text-[#c9d1d9]'
                    : 'prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-500 prose-strong:text-gray-900 prose-code:text-pink-600 prose-code:bg-pink-50 prose-code:px-1 prose-code:rounded prose-pre:bg-gray-50 prose-pre:border prose-pre:border-gray-200 prose-li:text-gray-700'
                }`}
                dangerouslySetInnerHTML={{ __html: selectedDoc.content }}
              />
            </div>
          </div>
        ) : (
          // Empty state
          <div className={`h-full flex items-center justify-center ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-400'}`}>
            <div className="text-center px-4">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select a document to view</p>
              <p className="text-sm mt-2">or click + to create a new one</p>
              
              {/* Quick Note button in empty state */}
              <button
                onClick={() => setShowQuickCapture(true)}
                className={`mt-6 flex items-center gap-2 mx-auto px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#238636] hover:bg-[#2ea043] text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                <Zap className="w-4 h-4" />
                Quick Capture
              </button>
            </div>
          </div>
        )}
        
        {/* Quick Capture Modal */}
        {showQuickCapture && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className={`w-full max-w-lg rounded-xl border ${
              theme === 'dark' 
                ? 'bg-[#0d1117] border-[#30363d]' 
                : 'bg-white border-gray-200'
            } shadow-2xl`}>
              <div className={`p-4 border-b ${theme === 'dark' ? 'border-[#30363d]' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      Quick Capture
                    </h2>
                  </div>
                  <button
                    onClick={() => setShowQuickCapture(false)}
                    className={`p-1 rounded ${theme === 'dark' ? 'text-[#8b949e] hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="p-4 space-y-4">
                <input
                  type="text"
                  placeholder="Title (optional)"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 text-sm border ${inputStyles}`}
                />
                
                <textarea
                  placeholder="What's on your mind?"
                  value={quickContent}
                  onChange={(e) => setQuickContent(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 text-sm border resize-none ${inputStyles} min-h-[120px]`}
                  autoFocus
                />
                
                <input
                  type="text"
                  placeholder="Tags (optional, comma separated)"
                  value={quickTags}
                  onChange={(e) => setQuickTags(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 text-sm border ${inputStyles}`}
                />
                
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="autoTag"
                    checked={autoTag}
                    onChange={(e) => setAutoTag(e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <label htmlFor="autoTag" className={`text-sm ${theme === 'dark' ? 'text-[#8b949e]' : 'text-gray-600'}`}>
                    Auto-detect tags from content
                  </label>
                </div>
                
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowQuickCapture(false)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      theme === 'dark'
                        ? 'text-[#8b949e] hover:text-white hover:bg-[#161b22]'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={quickCapture}
                    disabled={isQuickSaving || !quickContent.trim()}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isQuickSaving || !quickContent.trim()
                        ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        : theme === 'dark'
                          ? 'bg-[#238636] hover:bg-[#2ea043] text-white'
                          : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    {isQuickSaving ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}