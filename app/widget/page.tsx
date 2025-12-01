'use client';

import { Suspense, useEffect } from 'react';
import ChatWidget from '@/components/ChatWidget';

export default function WidgetPage() {
  // Get configuration from URL parameters or use defaults
  const getConfig = () => {
    if (typeof window === 'undefined') {
      return {
        apiEndpoint: '/api/chat',
        token: '',
      };
    }

    const params = new URLSearchParams(window.location.search);
    return {
      apiEndpoint: params.get('apiEndpoint') || '/api/chat',
      token: params.get('token') || '',
    };
  };

  const config = getConfig();

  // Notify parent window when widget opens/closes (for iframe resizing)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'widget-toggle') {
        window.parent.postMessage({
          type: 'widget-resize',
          open: event.data.open,
        }, '*');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div className="w-full h-full">
      <Suspense fallback={<div className="flex items-center justify-center h-full">Yükleniyor...</div>}>
        <ChatWidget
          apiEndpoint={config.apiEndpoint}
          token={config.token}
        />
      </Suspense>
    </div>
  );
}

