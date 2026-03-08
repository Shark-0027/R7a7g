import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { chatApi } from '../api/chat';
import type { ChatMessage } from '../api/chat';
import { useAppStore } from '../store/appStore';

interface ChatInterfaceProps {
  kbId: string;
}

export default function ChatInterface({ kbId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { currentLLM, topK, currentPromptId } = useAppStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming || !kbId) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
    };

    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content: '',
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput('');
    setIsStreaming(true);

    try {
      await chatApi.askQuestion(
        {
          kb_id: kbId,
          question: userMessage.content,
          top_k: topK,
          llm_id: currentLLM,
          prompt_id: currentPromptId || undefined,
        },
        (chunk, _done) => {
          setMessages((prev) => {
            const newMessages = [...prev];
            const lastMsg = newMessages[newMessages.length - 1];
            if (lastMsg.role === 'assistant') {
              lastMsg.content += chunk.content;
              if (chunk.sources) {
                lastMsg.sources = chunk.sources;
              }
            }
            return newMessages;
          });
        }
      );
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => {
        const newMessages = [...prev];
        const lastMsg = newMessages[newMessages.length - 1];
        if (lastMsg.role === 'assistant') {
          lastMsg.content += '\n\n❌ 错误: ' + (error as Error).message;
        }
        return newMessages;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!kbId) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="card p-8 text-center">
          <p style={{ color: '#8a8a8a' }}>← 请先从左侧选择或创建知识库</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center mt-20">
            <p className="text-lg" style={{ color: '#1a1a1a' }}>
              开始聊天
            </p>
            <p className="text-sm" style={{ color: '#8a8a8a' }}>
              基于知识库内容回答问题
            </p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className="card p-4 max-w-[80%]"
              style={{
                background: msg.role === 'user' ? '#0a0a0a' : '#ffffff',
                color: msg.role === 'user' ? '#ffffff' : '#1a1a1a',
              }}
            >
              {msg.role === 'user' ? (
                <div className="whitespace-pre-wrap">{msg.content}</div>
              ) : (
                <>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({ className, children, ...props }) {
                          const match = /language-(\w+)/.exec(className || '');
                          const inline = !match;
                          return !inline ? (
                            <SyntaxHighlighter
                              style={oneDark}
                              language={match[1]}
                              PreTag="div"
                            >
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code className={className} {...props}>
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>

                  {/* Streaming cursor */}
                  {isStreaming && index === messages.length - 1 && (
                    <span className="animate-pulse">▊</span>
                  )}

                  {/* Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <SourcesSection sources={msg.sources} />
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        className="p-4 border-t"
        style={{ borderColor: '#ebebeb', background: '#ffffff' }}
      >
        <div className="flex gap-2 max-w-4xl mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入问题... (Enter 发送, Shift+Enter 换行)"
            className="input flex-1 min-h-[44px] max-h-32 resize-none"
            rows={1}
            disabled={isStreaming}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            className="btn-primary"
          >
            {isStreaming ? '...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SourcesSection({
  sources,
}: {
  sources: ChatMessage['sources'];
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 pt-3 border-t" style={{ borderColor: '#ebebeb' }}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-sm flex items-center gap-1"
        style={{ color: '#8a8a8a' }}
      >
        参考资料 ({sources.length})
        <span className="text-xs">{isExpanded ? '▼' : '▶'}</span>
      </button>

      {isExpanded && (
        <div className="mt-3 space-y-2">
          {sources.map((source, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg"
              style={{ background: '#f7f7f7' }}
            >
              <div style={{ color: '#1a1a1a', fontWeight: 500 }}>
                {source.doc_name}
              </div>
              <div className="text-sm mt-1 line-clamp-3" style={{ color: '#8a8a8a' }}>
                {source.chunk_text}
              </div>
              <div className="text-xs mt-1" style={{ color: '#8a8a8a' }}>
                相似度: {(source.similarity * 100).toFixed(1)}%
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}