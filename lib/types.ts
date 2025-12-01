// API Response Types
export interface SendMessageResponse {
  run_id: string;
  message: string;
  thread_id?: string; // Include thread_id for client-side storage
  error?: string;
  debug?: {
    thread_id?: string;
    api_error?: any;
    api_key_configured?: boolean;
  };
}

export interface RunStatusResponse {
  status: 'in_progress' | 'completed' | 'failed';
  result?: any;
  error?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: Array<{
    type: 'text';
    text: {
      value: string;
    };
  }>;
  created_at: number;
}

export interface MessagesResponse {
  data: Message[];
  error?: string;
}

// Widget Configuration Types
export interface WidgetConfig {
  apiEndpoint: string;
  token: string;
  assistantId?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  primaryColor?: string;
  title?: string;
}

// User Session Types (for rate limiting)
export interface UserSession {
  threadId: string;
  questionCount: number;
  closedAt?: string; // ISO date string
}

// OpenAI API Types
export interface ThreadMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface RunResponse {
  id: string;
  status: string;
  error?: any;
}

export interface ThreadMessagesResponse {
  data: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: Array<{
      type: string;
      text?: {
        value: string;
      };
    }>;
    created_at: number;
  }>;
  error?: any;
}

