import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, getSessionId } from '@/lib/auth';
import { getUserSession } from '@/lib/rateLimit';
import OpenAIAssistant from '@/lib/openai';
import type { MessagesResponse } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const authResult = requireAuth(request);
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error || 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get session ID from token
    const authHeader = request.headers.get('authorization');
    const tokenFromHeader = authHeader?.replace('Bearer ', '');
    const tokenFromQuery = request.nextUrl.searchParams.get('token');
    const token = tokenFromHeader || tokenFromQuery || 'default-token';

    // Get thread ID from query parameter or session
    const threadIdFromQuery = request.nextUrl.searchParams.get('thread_id');
    let finalThreadId = threadIdFromQuery;
    
    if (!finalThreadId) {
      const sessionId = getSessionId(token);
      const session = getUserSession(sessionId);
      finalThreadId = session.threadId;
    }

    if (!finalThreadId) {
      // No thread yet, return empty messages
      return NextResponse.json({
        data: [],
      });
    }

    // Get messages from OpenAI
    const messagesResponse = await OpenAIAssistant.getMessages(finalThreadId);

    if (messagesResponse.error) {
      return NextResponse.json(
        { error: 'Mesajlar alınamadı.' },
        { status: 500 }
      );
    }

    const response: MessagesResponse = {
      data: messagesResponse.data.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content.map((content) => ({
          type: content.type as 'text',
          text: content.text || { value: '' },
        })),
        created_at: msg.created_at,
      })),
    };

    return NextResponse.json(response);
  } catch (error: any) {
    return NextResponse.json(
      {
        error: 'Internal server error: ' + error.message,
        line: error.line,
        file: error.file || 'unknown',
      },
      { status: 500 }
    );
  }
}

