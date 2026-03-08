import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

const documentsDirectory = path.join(process.cwd(), 'documents');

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
    if (!fs.existsSync(documentsDirectory)) {
      return NextResponse.json([], { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
    }

    const fileNames = fs.readdirSync(documentsDirectory);
    const allDocuments = fileNames
      .filter((fileName) => fileName.endsWith('.md'))
      .map((fileName) => {
        const fullPath = path.join(documentsDirectory, fileName);
        const fileContents = fs.readFileSync(fullPath, 'utf8');
        const { data, content } = matter(fileContents);
        
        const isCore = CORE_FILE_NAMES.has(fileName);
        
        return {
          id: fileName.replace(/\.md$/, ''),
          title: data.title || fileName.replace(/\.md$/, ''),
          date: data.date || new Date().toISOString().split('T')[0],
          tags: data.tags || [],
          summary: data.summary || '',
          fileName,
          isCore,
          content, // Include content for search
        };
      });

    // Sort by date descending
    allDocuments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json(allDocuments, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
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