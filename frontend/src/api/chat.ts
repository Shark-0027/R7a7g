export interface AskQuestionParams {
  kb_id: string;
  question: string;
  top_k: number;
  llm_id: string;
  prompt_id?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: {
    index: number;
    content: string;
    metadata: {
      source?: string;
      doc_id?: string;
      kb_id?: string;
      [key: string]: unknown;
    };
    similarity: number;
  }[];
}

export interface StreamChunk {
  content: string;
  sources?: ChatMessage['sources'];
}

export type ChatStreamCallback = (chunk: StreamChunk, done: boolean) => void;

export const chatApi = {
  askQuestion: (
    params: AskQuestionParams,
    onChunk: ChatStreamCallback
  ): Promise<void> => {
    const { kb_id, question, top_k, llm_id, prompt_id } = params;

    // Build query string (POST params as query params)
    const queryParams = new URLSearchParams({
      kb_id,
      question,
      top_k: top_k.toString(),
      llm_id,
    });
    if (prompt_id) {
      queryParams.append('prompt_id', prompt_id);
    }

    return new Promise((resolve, reject) => {
      const apiKey = localStorage.getItem('api_key') ?? '';

      fetch(`/api/v1/chat/ask?${queryParams.toString()}`, {
        method: 'POST',
        headers: {
          'Accept': 'text/event-stream',
          'X-Api-Key': apiKey,
        },
      })
        .then((response) => {
          if (!response.ok) {
            return response.json().then((err) => {
              throw new Error(err.message || 'Request failed');
            });
          }

          const reader = response.body?.getReader();
          if (!reader) {
            throw new Error('Response body is null');
          }

          const decoder = new TextDecoder();
          let buffer = '';

          const readStream = (): void => {
            reader.read().then(({ done, value }) => {
              if (done) {
                console.log('[SSE] Stream done, flushing buffer:', buffer);
                // Flush any remaining buffer
                if (buffer.trim()) {
                  const lines = buffer.split('\n');
                  for (const line of lines) {
                    if (!line.trim() || !line.startsWith('data: ')) continue;
                    const dataStr = line.slice(6).trim();
                    if (dataStr === '[DONE]') continue;
                    try {
                      const data = JSON.parse(dataStr);
                      console.log('[SSE] Final flush:', data);
                      if (data.done) {
                        onChunk({ content: '', sources: data.sources }, true);
                      } else if (data.token) {
                        onChunk({ content: data.token }, false);
                      }
                    } catch {}
                  }
                }
                resolve();
                return;
              }

              const chunk = decoder.decode(value, { stream: true });
              console.log('[SSE] Raw chunk:', chunk);
              buffer += chunk;

              // Split by newlines and process complete messages
              const lines = buffer.split('\n');
              buffer = lines.pop() ?? '';

              for (const line of lines) {
                console.log('[SSE] Processing line:', line);
                if (!line.trim() || !line.startsWith('data: ')) continue;

                const dataStr = line.slice(6).trim();
                if (dataStr === '[DONE]') {
                  console.log('[SSE] Received [DONE]');
                  resolve();
                  return;
                }

                try {
                  const data = JSON.parse(dataStr);
                  console.log('[SSE] Parsed data:', data);

                  if (data.token) {
                    // Token chunk
                    console.log('[SSE] Token:', data.token);
                    onChunk({ content: data.token }, false);
                  } else if (data.done) {
                    // Done with sources
                    console.log('[SSE] Done with sources:', data.sources);
                    onChunk(
                      {
                        content: '',
                        sources: data.sources,
                      },
                      true
                    );
                  } else if (data.error) {
                    console.log('[SSE] Error:', data.error);
                    reject(new Error(data.error));
                  }
                } catch (e) {
                  console.log('[SSE] Parse error:', e, 'for:', dataStr);
                  // Ignore JSON parse errors
                }
              }

              readStream();
            });
          };

          readStream();
        })
        .catch(reject);
    });
  },
};