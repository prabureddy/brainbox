import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

// AI Summarization endpoint
// Uses OpenRouter API (free tier available) to summarize documents
// Falls back to extractive summarization if API unavailable

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.SUMMARIZE_MODEL || 'openrouter/google/gemini-2.5-flash-lite';

async function generateAISummary(content: string): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error('OpenRouter API key not configured');
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      'X-Title': 'BrainBox',
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that summarizes documents. Provide a concise summary of the content below in 2-4 sentences. Focus on the key points and insights.'
        },
        {
          role: 'user',
          content: content.slice(0, 8000) // Limit to first 8000 chars to stay within token limits
        }
      ],
      max_tokens: 300,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI API error: ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || 'No summary available';
}

// Simple extractive summarization (fallback)
function extractiveSummary(content: string): string {
  // Split into sentences and score by position (first sentences are usually important)
  const sentences = content
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 20);
  
  if (sentences.length <= 3) {
    return content;
  }
  
  // Take first few sentences and some from middle/end
  const selected = [
    sentences[0],
    sentences[Math.floor(sentences.length / 3)],
    sentences[Math.floor(sentences.length * 2 / 3)],
  ].filter(Boolean);
  
  return selected.join('. ') + '.';
}

export async function POST(request: Request) {
  const { success: rateSuccess, remaining } = rateLimit(request.headers.get('x-forwarded-for') || 'unknown');
  if (!rateSuccess) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60', 'X-RateLimit-Remaining': '0' } }
    );
  }

  try {
    const { content, useAI } = await request.json();
    
    if (!content) {
      return NextResponse.json({ error: 'Missing content' }, { status: 400 });
    }

    let summary: string;
    let summaryType: 'ai' | 'extractive';

    if (useAI !== false && OPENROUTER_API_KEY) {
      try {
        summary = await generateAISummary(content);
        summaryType = 'ai';
      } catch (aiError) {
        console.warn('AI summarization failed, falling back to extractive:', aiError);
        summary = extractiveSummary(content);
        summaryType = 'extractive';
      }
    } else {
      summary = extractiveSummary(content);
      summaryType = 'extractive';
    }

    return NextResponse.json({ 
      summary,
      summaryType,
      contentLength: content.length
    }, { headers: { 'X-RateLimit-Remaining': remaining.toString() } });
  } catch (error) {
    console.error('Summarization error:', error);
    return NextResponse.json({ 
      error: 'Failed to summarize', 
      details: String(error) 
    }, { status: 500 });
  }
}

// Also support GET to check API status
export async function GET() {
  return NextResponse.json({
    status: 'available',
    aiEnabled: !!OPENROUTER_API_KEY,
    model: OPENROUTER_MODEL,
  });
}
