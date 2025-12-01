import { NextRequest } from 'next/server';

/**
 * Validates widget token from request
 * In production, this should check against a database
 */
export function validateToken(request: NextRequest): { valid: boolean; token?: string } {
  // Get token from header or query parameter
  const authHeader = request.headers.get('authorization');
  const tokenFromHeader = authHeader?.replace('Bearer ', '');
  const tokenFromQuery = request.nextUrl.searchParams.get('token');
  const token = tokenFromHeader || tokenFromQuery;

  if (!token) {
    return { valid: false };
  }

  // In production, validate token against database
  // For now, we'll use environment variable for allowed tokens
  const allowedTokens = process.env.WIDGET_ALLOWED_TOKENS?.split(',').filter(t => t.trim()) || [];
  
  // If no tokens configured, allow any token (development mode)
  if (allowedTokens.length === 0) {
    return { valid: true, token };
  }

  const isValid = allowedTokens.includes(token);
  return { valid: isValid, token };
}

/**
 * Middleware to check authentication
 */
export function requireAuth(request: NextRequest): { authorized: boolean; error?: string } {
  // Get token from header or query parameter
  const authHeader = request.headers.get('authorization');
  const tokenFromHeader = authHeader?.replace('Bearer ', '');
  const tokenFromQuery = request.nextUrl.searchParams.get('token');
  const token = tokenFromHeader || tokenFromQuery;

  // Development mode: if no tokens configured, allow any non-empty token
  const allowedTokens = process.env.WIDGET_ALLOWED_TOKENS?.split(',').filter(t => t.trim()) || [];
  if (allowedTokens.length === 0) {
    // Development mode: allow any token or no token
    return { authorized: true };
  }

  // Production mode: validate token
  if (!token) {
    return {
      authorized: false,
      error: 'Unauthorized: Invalid or missing token',
    };
  }

  const isValid = allowedTokens.includes(token);
  if (!isValid) {
    return {
      authorized: false,
      error: 'Unauthorized: Invalid or missing token',
    };
  }

  return { authorized: true };
}

/**
 * Get user session identifier from token
 * In production, this would map token to user/session in database
 */
export function getSessionId(token: string): string {
  // Use token as session identifier
  // In production, this could be a hash or database lookup
  // Use full token if shorter than 16 chars, otherwise use first 16 chars
  const tokenPart = token.length <= 16 ? token : token.substring(0, 16);
  return `session_${tokenPart}`;
}

