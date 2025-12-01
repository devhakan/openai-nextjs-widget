'use client';

import type { Message } from '@/lib/types';

interface MessageListProps {
  messages: Message[];
}

export default function MessageList({ messages }: MessageListProps) {
  return (
    <div className="flex flex-col gap-3 p-4 overflow-y-auto flex-1">
      {messages.length === 0 ? (
        <div className="text-center text-gray-500 mt-8 flex flex-col items-center justify-center h-full">
          <svg
            className="w-16 h-16 text-gray-300 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          <p className="text-lg font-medium">Merhaba!</p>
          <p className="text-sm">Size nasıl yardımcı olabilirim?</p>
        </div>
      ) : (
        messages.map((message) => {
          const textContent = message.content
            .filter((c) => c.type === 'text')
            .map((c) => c.text?.value || '')
            .join('');

          return (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              } animate-in fade-in slide-in-from-bottom-2`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                }`}
              >
                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{textContent}</div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

