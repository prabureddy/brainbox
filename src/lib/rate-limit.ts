import { NextResponse } from 'next/server';

// Simple in-memory rate limiter
// For production with Vercel, use Upstash Redis: https://upstash.com
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS = 30; // 30 requests per minute

export function rateLimit(ip: string): { success: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    return { success: true, remaining: MAX_REQUESTS - 1 };
  }
  
  if (record.count >= MAX_REQUESTS) {
    return { success: false, remaining: 0 };
  }
  
  record.count++;
  rateLimitMap.set(ip, record);
  return { success: true, remaining: MAX_REQUESTS - record.count };
}

export function withRateLimit(request: Request, handler: () => NextResponse): NextResponse {
  const ip = request.headers.get('x-forwarded-for') || 'unknown';
  const { success, remaining } = rateLimit(ip);
  
  if (!success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }
  
  const response = handler();
  response.headers.set('X-RateLimit-Remaining', remaining.toString());
  return response;
}

// Clean up old entries periodically
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateLimitMap.entries()) {
      if (now > record.resetTime + WINDOW_MS) {
        rateLimitMap.delete(ip);
      }
    }
  }, 5 * 60 * 1000); // Clean every 5 minutes
}