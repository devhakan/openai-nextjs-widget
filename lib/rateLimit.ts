import type { UserSession } from './types';

// In-memory storage for user sessions
// In production, this should be stored in a database
const userSessions = new Map<string, UserSession>();

const GPT_QUESTION_LIMIT = parseInt(process.env.GPT_QUESTION_LIMIT || '15', 10);

/**
 * Get or create user session
 */
export function getUserSession(sessionId: string): UserSession {
  if (!userSessions.has(sessionId)) {
    userSessions.set(sessionId, {
      threadId: '',
      questionCount: 0,
    });
  }
  return userSessions.get(sessionId)!;
}

/**
 * Update user session
 */
export function updateUserSession(sessionId: string, updates: Partial<UserSession>): void {
  const session = getUserSession(sessionId);
  userSessions.set(sessionId, { ...session, ...updates });
}

/**
 * Check if user has exceeded question limit
 */
export function checkRateLimit(sessionId: string): { allowed: boolean; error?: string } {
  const session = getUserSession(sessionId);

  // Check if closed_at time has passed
  if (session.closedAt) {
    const closedAtDate = new Date(session.closedAt);
    const now = new Date();

    if (closedAtDate > now) {
      return {
        allowed: false,
        error: 'Limit aşımı',
      };
    }

    // If closed_at has passed and question count is at limit, reset
    if (session.questionCount === GPT_QUESTION_LIMIT && closedAtDate < now) {
      updateUserSession(sessionId, {
        questionCount: 0,
        closedAt: undefined,
      });
    }
  }

  // Check if question count is at limit
  if (session.questionCount >= GPT_QUESTION_LIMIT) {
    // Set closed_at to 1 hour from now
    const oneHourLater = new Date();
    oneHourLater.setHours(oneHourLater.getHours() + 1);

    updateUserSession(sessionId, {
      closedAt: oneHourLater.toISOString(),
    });

    return {
      allowed: false,
      error: 'Limit aşımı',
    };
  }

  return { allowed: true };
}

/**
 * Increment question count after successful question
 */
export function incrementQuestionCount(sessionId: string): void {
  const session = getUserSession(sessionId);
  const newCount = session.questionCount + 1;

  updateUserSession(sessionId, {
    questionCount: newCount,
  });

  // If limit reached, set closed_at
  if (newCount === GPT_QUESTION_LIMIT) {
    const oneHourLater = new Date();
    oneHourLater.setHours(oneHourLater.getHours() + 1);

    updateUserSession(sessionId, {
      closedAt: oneHourLater.toISOString(),
    });
  }
}

/**
 * Get thread ID for session, create if doesn't exist
 */
export async function getOrCreateThreadId(sessionId: string, createThread: () => Promise<string>): Promise<string> {
  const session = getUserSession(sessionId);

  if (!session.threadId) {
    const threadId = await createThread();
    updateUserSession(sessionId, { threadId });
    return threadId;
  }

  return session.threadId;
}

