/**
 * Chat Widget Embed Script
 * 
 * Usage:
 * <script src="https://yourdomain.com/widget.js" 
 *         data-api-endpoint="https://yourdomain.com/api/chat" 
 *         data-token="your-token-here">
 * </script>
 */

(function() {
  'use strict';

  // Get configuration from script tag attributes
  const script = document.currentScript || document.querySelector('script[src*="widget.js"]');
  const apiEndpoint = script?.getAttribute('data-api-endpoint') || '/api/chat';
  const token = script?.getAttribute('data-token') || '';
  const widgetUrl = script?.getAttribute('data-widget-url') || '/widget';

  // Create iframe container
  const container = document.createElement('div');
  container.id = 'chat-widget-container';
  container.style.cssText = 'position: fixed; bottom: 0; right: 0; z-index: 9999; border: none;';

  // Create iframe
  const iframe = document.createElement('iframe');
  
  // Get base URL from script src or use current origin
  const scriptSrc = script?.src || '';
  const baseUrl = scriptSrc ? scriptSrc.substring(0, scriptSrc.lastIndexOf('/')) : window.location.origin;
  const widgetFullUrl = new URL(widgetUrl, baseUrl);
  
  // Add query parameters
  widgetFullUrl.searchParams.set('apiEndpoint', apiEndpoint);
  if (token) {
    widgetFullUrl.searchParams.set('token', token);
  }

  iframe.src = widgetFullUrl.toString();
  iframe.style.cssText = 'width: 100%; height: 100%; border: none;';
  iframe.allow = 'clipboard-read; clipboard-write';
  iframe.setAttribute('title', 'Chat Widget');

  // Set iframe size
  const updateIframeSize = () => {
    // Check if widget is open (you might need to communicate with iframe)
    // For now, we'll use a fixed size when visible
    container.style.width = '400px';
    container.style.height = '600px';
  };

  // Append to body
  container.appendChild(iframe);
  document.body.appendChild(container);

  // Listen for messages from iframe to resize
  window.addEventListener('message', function(event) {
    // Verify origin for security
    if (event.origin !== window.location.origin) {
      return;
    }

    if (event.data.type === 'widget-resize') {
      if (event.data.open) {
        container.style.width = '400px';
        container.style.height = '600px';
      } else {
        container.style.width = '60px';
        container.style.height = '60px';
      }
    }
  });

  // Initial size (closed state - just button)
  container.style.width = '60px';
  container.style.height = '60px';

  // Make iframe responsive
  iframe.onload = function() {
    updateIframeSize();
  };
})();

