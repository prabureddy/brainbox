import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

const documentsDirectory = path.join(process.cwd(), 'documents');

// Quick capture - simple API to rapidly save thoughts without full document creation
export async function POST(request: Request) {
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const { content, title, tags, autoTag } = await request.json();
    
    if (!content) {
      return NextResponse.json({ error: 'Missing content' }, { status: 400 });
    }

    // Generate ID from title or timestamp
    const id = title 
      ? title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      : `quick-${Date.now()}`;
    
    const date = new Date().toISOString().split('T')[0];
    const generatedTags = tags || [];
    
    // Simple auto-tagging based on keywords (no AI needed)
    if (autoTag !== false) {
      const contentLower = content.toLowerCase();
      const tagKeywords: Record<string, string[]> = {
        'idea': ['idea', 'think', 'maybe', 'could', 'should'],
        'task': ['todo', 'task', 'need to', 'must', 'will do'],
        'meeting': ['meeting', 'call', 'discuss', 'talk with', 'sync'],
        'code': ['code', 'function', 'class', 'bug', 'fix', 'implement'],
        'money': ['money', 'price', 'cost', 'revenue', 'payment', 'invoice'],
        'journal': ['feeling', 'today', 'learned', 'reflect'],
      };
      
      for (const [tag, keywords] of Object.entries(tagKeywords)) {
        if (keywords.some(k => contentLower.includes(k)) && !generatedTags.includes(tag)) {
          generatedTags.push(tag);
        }
      }
    }

    // Default title if not provided
    const docTitle = title || id;
    
    // Create document with YAML frontmatter
    const fullContent = `---
title: "${docTitle}"
date: "${date}"
tags: [${generatedTags.map((t: string) => `"${t}"`).join(', ')}]
summary: "${content.slice(0, 150).replace(/"/g, '\\"')}${content.length > 150 ? '...' : ''}"
---

${content}`;

    const fileName = `${id}.md`;
    const fullPath = path.join(documentsDirectory, fileName);
    
    // Handle duplicate - append timestamp
    let finalPath = fullPath;
    let finalId = id;
    if (fs.existsSync(fullPath)) {
      const timestamp = Date.now();
      finalId = `${id}-${timestamp}`;
      finalPath = path.join(documentsDirectory, `${finalId}.md`);
    }

    fs.writeFileSync(finalPath, fullContent, 'utf8');
    
    return NextResponse.json({ 
      success: true, 
      id: finalId, 
      fileName: `${finalId}.md`,
      tags: generatedTags
    }, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    console.error('Quick capture error:', error);
    return NextResponse.json({ error: 'Failed to capture note', details: String(error) }, { status: 500 });
  }
}
