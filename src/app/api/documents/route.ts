import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';
import { NextResponse } from 'next/server';

const documentsDirectory = path.join(process.cwd(), 'documents');

// Core files that cannot be deleted - match exact names
const CORE_FILE_NAMES = new Set([
  'AGENTS.md', 'SOUL.md', 'USER.md', 'MEMORY.md', 'TOOLS.md', 
  'IDENTITY.md', 'HEARTBEAT.md', 'BOOTSTRAP.md', 'README.md', 'package.json'
]);

export async function GET() {
  try {
    if (!fs.existsSync(documentsDirectory)) {
      return NextResponse.json([]);
    }

    const fileNames = fs.readdirSync(documentsDirectory);
    const allDocuments = await Promise.all(
      fileNames
        .filter((fileName) => fileName.endsWith('.md'))
        .map(async (fileName) => {
          const fullPath = path.join(documentsDirectory, fileName);
          const fileContents = fs.readFileSync(fullPath, 'utf8');
          const { data } = matter(fileContents);
          
          // Check if this is a core file
          const isCore = CORE_FILE_NAMES.has(fileName);
          
          return {
            id: fileName.replace(/\.md$/, ''),
            title: data.title || fileName.replace(/\.md$/, ''),
            date: data.date || new Date().toISOString().split('T')[0],
            tags: data.tags || [],
            summary: data.summary || '',
            fileName,
            isCore,
          };
        })
    );

    // Sort by date descending
    allDocuments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json(allDocuments);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { id, content } = await request.json();
    
    if (!id || !content) {
      return NextResponse.json({ error: 'Missing id or content' }, { status: 400 });
    }

    const fileName = `${id}.md`;
    const fullPath = path.join(documentsDirectory, fileName);
    
    // Check if file already exists
    if (fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'Document already exists' }, { status: 409 });
    }

    // Write the file
    fs.writeFileSync(fullPath, content, 'utf8');
    
    return NextResponse.json({ success: true, id, fileName });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create document' }, { status: 500 });
  }
}
