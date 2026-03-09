import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

const documentsDirectory = path.join(process.cwd(), 'documents');
const coreDirectory = path.join(documentsDirectory, 'core');
const journalDirectory = path.join(documentsDirectory, 'journal');

const CORE_FILE_NAMES = new Set([
  'AGENTS.md', 'SOUL.md', 'USER.md', 'MEMORY.md', 'TOOLS.md', 
  'IDENTITY.md', 'HEARTBEAT.md', 'BOOTSTRAP.md', 'README.md', 'package.json'
]);

export async function GET(request: Request) {
  // Rate limit check
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const allDocuments: any[] = [];

    // Fetch core files from documents/core/
    if (fs.existsSync(coreDirectory)) {
      const fileNames = fs.readdirSync(coreDirectory);
      fileNames
        .filter((fileName) => fileName.endsWith('.md'))
        .forEach((fileName) => {
          const fullPath = path.join(coreDirectory, fileName);
          const fileContents = fs.readFileSync(fullPath, 'utf8');
          const { data, content } = matter(fileContents);
          
          allDocuments.push({
            id: `core-${fileName.replace(/\.md$/, '')}`,
            title: data.title || fileName.replace(/\.md$/, ''),
            date: data.date || new Date().toISOString().split('T')[0],
            tags: data.tags || [],
            summary: data.summary || '',
            fileName,
            isCore: true,
            content,
            source: 'core',
          });
        });
    }

    // Fetch journal files from documents/journal/
    if (fs.existsSync(journalDirectory)) {
      const journalFiles = fs.readdirSync(journalDirectory);
      journalFiles
        .filter((fileName) => fileName.endsWith('.md'))
        .forEach((fileName) => {
          const fullPath = path.join(journalDirectory, fileName);
          const fileContents = fs.readFileSync(fullPath, 'utf8');
          const { data, content } = matter(fileContents);
          
          allDocuments.push({
            id: `journal-${fileName.replace(/\.md$/, '')}`,
            title: data.title || fileName.replace(/\.md$/, ''),
            date: data.date || fileName.replace(/\.md$/, ''),
            tags: data.tags || ['journal'],
            summary: data.summary || 'Journal entry',
            fileName,
            isCore: false,
            content,
            source: 'journal',
          });
        });
    }

    // Fetch user-created docs from documents/ (excluding core and journal subdirs)
    if (fs.existsSync(documentsDirectory)) {
      const fileNames = fs.readdirSync(documentsDirectory);
      fileNames
        .filter((fileName) => fileName.endsWith('.md'))
        .forEach((fileName) => {
          const fullPath = path.join(documentsDirectory, fileName);
          const fileContents = fs.readFileSync(fullPath, 'utf8');
          const { data, content } = matter(fileContents);
          
          allDocuments.push({
            id: fileName.replace(/\.md$/, ''),
            title: data.title || fileName.replace(/\.md$/, ''),
            date: data.date || new Date().toISOString().split('T')[0],
            tags: data.tags || [],
            summary: data.summary || '',
            fileName,
            isCore: false,
            content,
            source: 'created',
          });
        });
    }

    // Sort by date descending
    allDocuments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json(allDocuments, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    console.error('Document fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch documents', details: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  // Rate limit check
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const { id, content } = await request.json();
    
    if (!id || !content) {
      return NextResponse.json({ error: 'Missing id or content' }, { status: 400 });
    }

    const fileName = `${id}.md`;
    const fullPath = path.join(documentsDirectory, fileName);
    
    if (fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'Document already exists' }, { status: 409 });
    }

    fs.writeFileSync(fullPath, content, 'utf8');
    
    return NextResponse.json({ success: true, id, fileName }, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create document' }, { status: 500 });
  }
}
