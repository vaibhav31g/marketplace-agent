'use client';

import { useChat } from '@ai-sdk/react';
import { useState } from 'react';

export default function Chat() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status, error } = useChat({
    onError: (err) => console.error('Chat error:', err),
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  return (
    <div className="flex flex-col w-full max-w-md py-24 mx-auto stretch">
      {error && (
        <div className="mb-4 p-3 rounded bg-red-100 text-red-800 text-sm">
          {error.message}
        </div>
      )}
      {messages.map((message) => (
        <div key={message.id} className="whitespace-pre-wrap">
          {message.role === 'user' ? 'User: ' : 'AI: '}
          {message.parts.map((part, i) => {
            switch (part.type) {
              case 'text':
                return <span key={`${message.id}-${i}`}>{part.text} 
                </span>;
              default:
                return null;
            }
          })}
        </div>
      ))}
      <br />
      {isLoading && <div className="text-gray-500 text-sm">Thinking...</div>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = input.trim();
          if (!text || isLoading) return;
          sendMessage({ text });
          setInput('');
        }}
      >
        <input
          className="fixed bottom-0 w-full max-w-md p-2 mb-8 border border-gray-300 rounded shadow-xl"
          value={input}
          placeholder="Say something..."
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
        />
      </form>
      <br />
    </div>
  );
}
