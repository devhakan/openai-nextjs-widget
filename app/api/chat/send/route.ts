import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, getSessionId } from '@/lib/auth';
import { checkRateLimit, getOrCreateThreadId, incrementQuestionCount } from '@/lib/rateLimit';
import OpenAIAssistant from '@/lib/openai';
import type { SendMessageResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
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
    const token = request.headers.get('authorization')?.replace('Bearer ', '') ||
                  request.nextUrl.searchParams.get('token') || '';
    const sessionId = getSessionId(token);

    // Check rate limit
    const rateLimitResult = checkRateLimit(sessionId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: rateLimitResult.error || 'Limit aşımı' },
        { status: 402 }
      );
    }

    // Get message from request body
    const body = await request.json();
    const userMessage = body.message;

    if (!userMessage || typeof userMessage !== 'string' || userMessage.trim() === '') {
      return NextResponse.json(
        { error: 'Message cannot be empty' },
        { status: 400 }
      );
    }

    // Check if client wants to start a new conversation
    const startNew = body.start_new === true;
    
    // Get or create thread ID
    let threadId: string;
    if (startNew) {
      // Start new conversation - create new thread
      threadId = await OpenAIAssistant.createThread();
      // Update session with new thread ID
      const { updateUserSession } = await import('@/lib/rateLimit');
      updateUserSession(sessionId, { threadId });
    } else {
      // Continue existing conversation
      threadId = await getOrCreateThreadId(
        sessionId,
        () => OpenAIAssistant.createThread()
      );
    }

    if (!threadId) {
      return NextResponse.json(
        { error: 'Thread ID is empty or null' },
        { status: 500 }
      );
    }

    // Send message to OpenAI
    const messageResponse = await OpenAIAssistant.sendMessage(threadId, userMessage);

    if (messageResponse.error) {
      return NextResponse.json(
        {
          error: 'Message could not be sent.',
          debug: {
            thread_id: threadId,
            api_error: messageResponse.error,
            api_key_configured: !!process.env.OPENAI_API_KEY,
          },
        },
        { status: 500 }
      );
    }

    // Start run
    const runResponse = await OpenAIAssistant.startRun(threadId);

    if (!runResponse.id) {
      return NextResponse.json(
        { error: 'Run işlemi başlatılamadı' },
        { status: 500 }
      );
    }

    // Increment question count (will be finalized when run completes)
    // For now, we'll increment it here, but it should ideally be done after completion

    const response: SendMessageResponse = {
      run_id: runResponse.id,
      message: 'Run işlemi başarıyla başlatıldı.',
      thread_id: threadId, // Include thread_id in response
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

