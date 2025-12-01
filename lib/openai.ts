import OpenAI from 'openai';
import type { RunResponse, ThreadMessagesResponse } from './types';

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error('OPENAI_API_KEY environment variable is not set');
}

const openai = new OpenAI({
  apiKey,
});

const ASSISTANT_ID = process.env.OPENAI_ASSISTANT_ID || 'asst_t6m3ABDoVppe67DpR3FxitTI';

/**
 * OpenAI Assistant API wrapper
 */
export class OpenAIAssistant {
  /**
   * Send a message to a thread
   */
  static async sendMessage(threadId: string, message: string): Promise<{ id: string; error?: any }> {
    try {
      const response = await openai.beta.threads.messages.create(threadId, {
        role: 'user',
        content: message,
      });

      return { id: response.id };
    } catch (error: any) {
      return {
        id: '',
        error: error.message || 'Message could not be sent.',
      };
    }
  }

  /**
   * Create a new thread
   */
  static async createThread(): Promise<string> {
    try {
      const thread = await openai.beta.threads.create();
      return thread.id;
    } catch (error: any) {
      throw new Error(`Thread could not be created: ${error.message}`);
    }
  }

  /**
   * Start a run for a thread
   */
  static async startRun(threadId: string): Promise<RunResponse> {
    try {
      const run = await openai.beta.threads.runs.create(threadId, {
        assistant_id: ASSISTANT_ID,
      });

      return {
        id: run.id,
        status: run.status,
      };
    } catch (error: any) {
      return {
        id: '',
        status: 'failed',
        error: error.message || 'Run işlemi başlatılamadı',
      };
    }
  }

  /**
   * Check run status
   */
  static async checkRunStatus(threadId: string, runId: string): Promise<RunResponse> {
    try {
      if (!threadId || !runId) {
        return {
          id: runId || '',
          status: 'failed',
          error: `Missing parameters: threadId=${threadId}, runId=${runId}`,
        };
      }
      
      // Debug: Log parameters
      console.log('checkRunStatus called with:', { threadId, runId, threadIdType: typeof threadId, runIdType: typeof runId });
      
      // OpenAI SDK: retrieve(runId, { thread_id: threadId })
      // The SDK expects: retrieve(runID, params) where params contains thread_id
      const run = await openai.beta.threads.runs.retrieve(runId, {
        thread_id: threadId,
      });
      
      console.log('checkRunStatus success:', { runId: run.id, status: run.status });
      
      return {
        id: run.id,
        status: run.status,
      };
    } catch (error: any) {
      console.error('checkRunStatus error:', {
        message: error.message,
        threadId,
        runId,
        errorDetails: error,
      });
      return {
        id: runId,
        status: 'failed',
        error: error.message || 'Run durumu alınamadı.',
      };
    }
  }

  /**
   * Get messages from a thread
   */
  static async getMessages(threadId: string): Promise<ThreadMessagesResponse> {
    try {
      const messages = await openai.beta.threads.messages.list(threadId);
      return {
        data: messages.data.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content.map((content: any) => ({
            type: content.type,
            text: content.type === 'text' ? { value: content.text?.value || '' } : undefined,
          })),
          created_at: msg.created_at,
        })),
      };
    } catch (error: any) {
      return {
        data: [],
        error: error.message || 'Mesajlar alınamadı.',
      };
    }
  }
}

export default OpenAIAssistant;

