import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';
import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

const documentsDirectory = path.join(process.cwd(), 'documents');
const coreDirectory = path.join(documentsDirectory, 'core');
const journalDirectory = path.join(documentsDirectory, 'journal');

const CORE_FILE_NAMES = new Set([
  'AGENTS.md', 'SOUL.md', 'USER.md', 'MEMORY.md', 'TOOLS.md', 
  'IDENTITY.md', 'HEARTBEAT.md', 'BOOTSTRAP.md', 'README.md', 'package.json'
]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Rate limit check
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const { id } = await params;
    
    let fullPath: string;
    let isCore = false;
    let source = 'created';
    
    if (id.startsWith('core-')) {
      // Core file
      const fileName = id.replace('core-', '') + '.md';
      fullPath = path.join(coreDirectory, fileName);
      isCore = true;
      source = 'core';
    } else if (id.startsWith('journal-')) {
      // Journal file
      const fileName = id.replace('journal-', '') + '.md';
      fullPath = path.join(journalDirectory, fileName);
      source = 'journal';
    } else {
      // Regular document
      fullPath = path.join(documentsDirectory, `${id}.md`);
    }
    
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'Document not found', path: fullPath }, { status: 404 });
    }

    const fileContents = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = matter(fileContents);
    
    const processedContent = await remark()
      .use(html)
      .process(content);
    
    const contentHtml = processedContent.toString();

    return NextResponse.json({
      id,
      title: data.title || id,
      date: data.date || new Date().toISOString().split('T')[0],
      tags: data.tags || [],
      summary: data.summary || '',
      content: contentHtml,
      rawContent: content,
      isCore,
      source,
    }, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    console.error('Document fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch document', details: String(error) }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Rate limit check
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const { id } = await params;
    
    let fullPath: string;
    
    if (id.startsWith('core-') || id.startsWith('journal-')) {
      return NextResponse.json({ error: 'Cannot delete core or journal files' }, { status: 403 });
    }
    
    fullPath = path.join(documentsDirectory, `${id}.md`);
    
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    fs.unlinkSync(fullPath);
    
    return NextResponse.json({ success: true }, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
  }
}
