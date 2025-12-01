'use client';

import { useState, useEffect, useRef } from 'react';
import MessageList from './MessageList';
import type { Message, RunStatusResponse, MessagesResponse } from '@/lib/types';

interface ChatWidgetProps {
  apiEndpoint?: string;
  token?: string;
}

export default function ChatWidget({ 
  apiEndpoint = '/api/chat',
  token = ''
}: ChatWidgetProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load thread ID from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storageKey = `chat_widget_thread_${token || 'default'}`;
      const storedThreadId = localStorage.getItem(storageKey);
      if (storedThreadId) {
        setThreadId(storedThreadId);
      }
    }
  }, [token]);

  // Save thread ID to localStorage when it changes
  useEffect(() => {
    if (threadId && typeof window !== 'undefined') {
      const storageKey = `chat_widget_thread_${token || 'default'}`;
      localStorage.setItem(storageKey, threadId);
    }
  }, [threadId, token]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load messages on mount or when threadId changes
  useEffect(() => {
    if (threadId) {
      loadMessages(threadId);
    }
  }, [threadId]);

  // Notify parent window when widget opens/closes (for iframe resizing)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({
        type: 'widget-resize',
        open: isOpen,
      }, '*');
    }
  }, [isOpen]);

  const loadMessages = async (threadIdToLoad?: string | null) => {
    try {
      const threadIdToUse = threadIdToLoad !== undefined ? threadIdToLoad : threadId;
      
      let url = `${apiEndpoint}/messages`;
      const params = new URLSearchParams();
      if (threadIdToUse) {
        params.append('thread_id', threadIdToUse);
      }
      if (token) {
        params.append('token', token);
      }
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Mesajlar yüklenemedi';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          errorMessage = `${errorMessage} (${response.status}: ${response.statusText})`;
        }
        throw new Error(errorMessage);
      }

      const data: MessagesResponse = await response.json();
      
      // Reverse messages to show oldest first
      setMessages([...data.data].reverse());
    } catch (err: any) {
      console.error('Error loading messages:', err);
      setError(err.message);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);
    setError(null);

    // Add user message to UI immediately
    const tempUserMessage: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: [{ type: 'text', text: { value: userMessage } }],
      created_at: Date.now() / 1000,
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    try {
      // Send message
      // If threadId doesn't exist, start a new conversation
      const sendUrl = `${apiEndpoint}/send${token ? `?token=${token}` : ''}`;
      const sendResponse = await fetch(sendUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ 
          message: userMessage,
          start_new: !threadId // Start new conversation if no threadId exists
        }),
      });

      if (!sendResponse.ok) {
        const errorData = await sendResponse.json();
        throw new Error(errorData.error || 'Mesaj gönderilemedi');
      }

      const sendData = await sendResponse.json();
      const runId = sendData.run_id;
      const receivedThreadId = sendData.thread_id;

      if (!runId) {
        throw new Error('Run ID alınamadı');
      }

      // Store thread_id immediately if received
      if (receivedThreadId) {
        setThreadId(receivedThreadId);
      }

      // Use the current thread ID (received or existing)
      const currentThreadId = receivedThreadId || threadId;
      
      if (!currentThreadId) {
        throw new Error('Thread ID bulunamadı');
      }

      // Poll for run status
      await pollRunStatus(runId, currentThreadId);

      // Reload messages to get assistant response
      // Use receivedThreadId directly since setState is async
      const finalThreadId = receivedThreadId || threadId;
      if (finalThreadId) {
        await loadMessages(finalThreadId);
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      setError(err.message);
      // Remove temp user message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== tempUserMessage.id));
    } finally {
      setIsLoading(false);
    }
  };

  const pollRunStatus = async (runId: string, currentThreadId: string | null = null): Promise<void> => {
    const maxAttempts = 60; // 60 attempts max
    const pollInterval = 2000; // 2 seconds
    const finalThreadId = currentThreadId || threadId;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        let statusUrl = `${apiEndpoint}/status?run_id=${runId}`;
        if (finalThreadId) {
          statusUrl += `&thread_id=${finalThreadId}`;
        }
        if (token) {
          statusUrl += `&token=${token}`;
        }
        
        const statusResponse = await fetch(statusUrl, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!statusResponse.ok) {
          const errorText = await statusResponse.text();
          let errorMessage = 'Run durumu kontrol edilemedi';
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error || errorMessage;
            // Include debug info if available
            if (errorData.debug) {
              errorMessage += ` (Thread: ${errorData.debug.thread_id}, Run: ${errorData.debug.run_id})`;
            }
          } catch {
            errorMessage = `${errorMessage} (${statusResponse.status}: ${statusResponse.statusText})`;
          }
          console.error('Status check failed:', {
            status: statusResponse.status,
            statusText: statusResponse.statusText,
            errorText,
            finalThreadId,
            runId,
          });
          throw new Error(errorMessage);
        }

        const statusData: RunStatusResponse = await statusResponse.json();

        if (statusData.status === 'completed') {
          return;
        }

        if (statusData.status === 'failed') {
          throw new Error('Run başarısız oldu');
        }

        // Wait before next poll
        await new Promise((resolve) => setTimeout(resolve, pollInterval));
      } catch (err: any) {
        throw err;
      }
    }

    throw new Error('Run zaman aşımına uğradı');
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startNewConversation = async () => {
    if (typeof window !== 'undefined') {
      const storageKey = `chat_widget_thread_${token || 'default'}`;
      localStorage.removeItem(storageKey);
    }
    setThreadId(null);
    setMessages([]);
    setError(null);
    // Note: New thread will be created automatically when next message is sent
  };

  return (
    <div className="absolute bottom-0 right-0 w-full h-full flex items-end justify-end p-4">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition-all hover:scale-110"
          aria-label="Chat'i aç"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </button>
      ) : (
        <div className="bg-white rounded-lg shadow-2xl w-full max-w-md h-full max-h-[600px] flex flex-col animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg flex justify-between items-center shadow-md">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Chat Desteği</h2>
              {threadId && (
                <button
                  onClick={startNewConversation}
                  className="text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded transition-colors"
                  title="Yeni konuşma başlat"
                >
                  Yeni
                </button>
              )}
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:text-gray-200 transition-colors"
              aria-label="Chat'i kapat"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto bg-gray-50">
            <MessageList messages={messages} />
            <div ref={messagesEndRef} />
          </div>

          {/* Error message */}
          {error && (
            <div className="px-4 py-2 bg-red-100 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Input area */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Mesajınızı yazın..."
                disabled={isLoading}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all hover:shadow-md active:scale-95"
              >
                {isLoading ? (
                  <svg
                    className="animate-spin h-5 w-5"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                ) : (
                  'Gönder'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

