import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, getSessionId } from '@/lib/auth';
import { getUserSession, incrementQuestionCount } from '@/lib/rateLimit';
import OpenAIAssistant from '@/lib/openai';
import type { RunStatusResponse } from '@/lib/types';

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

    // Get run ID and thread ID from query parameters
    const runId = request.nextUrl.searchParams.get('run_id');
    const threadId = request.nextUrl.searchParams.get('thread_id');
    
    if (!runId) {
      return NextResponse.json(
        { error: 'run_id parameter is required' },
        { status: 400 }
      );
    }

    // Use thread_id from query if provided, otherwise try to get from session
    let finalThreadId = threadId;
    if (!finalThreadId) {
      const sessionId = getSessionId(token);
      const session = getUserSession(sessionId);
      finalThreadId = session.threadId;
    }

    // Debug: Log finalThreadId
    console.log('Status check:', { 
      finalThreadId, 
      runId, 
      threadIdFromQuery: threadId,
      finalThreadIdType: typeof finalThreadId,
      runIdType: typeof runId,
    });

    if (!finalThreadId) {
      return NextResponse.json(
        { 
          error: 'Thread ID not found. Please provide thread_id parameter or send a message first.',
          debug: {
            threadIdFromQuery: threadId,
            sessionId: getSessionId(token),
          }
        },
        { status: 400 }
      );
    }

    // Check run status - ensure both parameters are strings
    const runStatusResponse = await OpenAIAssistant.checkRunStatus(String(finalThreadId), String(runId));

    if (runStatusResponse.error) {
      return NextResponse.json(
        { 
          error: 'Run durumu alınamadı.',
          debug: {
            thread_id: finalThreadId,
            run_id: runId,
            api_error: runStatusResponse.error,
          }
        },
        { status: 500 }
      );
    }

    // If run is not completed, return in_progress status
    if (runStatusResponse.status !== 'completed') {
      const response: RunStatusResponse = {
        status: 'in_progress',
      };
      return NextResponse.json(response);
    }

    // Get session ID for rate limiting
    const sessionId = getSessionId(token);
    
    // Run completed - increment question count
    incrementQuestionCount(sessionId);

    // Get full run details
    const fullRunResponse = await OpenAIAssistant.checkRunStatus(finalThreadId, runId);

    const response: RunStatusResponse = {
      status: 'completed',
      result: fullRunResponse,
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

