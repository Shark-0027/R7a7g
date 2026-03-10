import { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { promptsApi } from '../api/prompts';

export default function ConfigPanel() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [promptText, setPromptText] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);

  const {
    currentKbId,
    currentEmbedding,
    topK,
    currentPromptId,
    promptTemplates,
    setTopK,
    setCurrentPromptId,
    setUseSelectedPrompt,
    fetchPromptTemplates,
  } = useAppStore();

  useEffect(() => {
    if (currentKbId) {
      fetchPromptTemplates(currentKbId);
    }
  }, [currentKbId, fetchPromptTemplates]);

  useEffect(() => {
    const selectedPrompt = promptTemplates.find(
      (p) => p.id === currentPromptId
    );
    if (selectedPrompt) {
      setPromptText(selectedPrompt.template_content);
    }
  }, [currentPromptId, promptTemplates]);

  const handleSavePrompt = async () => {
    if (!currentKbId || !promptText.trim()) return;

    setIsSavingPrompt(true);
    try {
      await promptsApi.savePrompt(currentKbId, 'Custom Prompt', promptText);
      await fetchPromptTemplates(currentKbId);
    } catch (error) {
      console.error('Failed to save prompt:', error);
    } finally {
      setIsSavingPrompt(false);
    }
  };

  const handleUsePrompt = () => {
    if (!promptText.trim()) return;
    setUseSelectedPrompt(promptText);
  };

  const handleDeletePrompt = async (promptId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('确定要删除这个 Prompt 吗？')) return;

    try {
      await promptsApi.deletePrompt(promptId);
      if (currentPromptId === promptId) {
        setCurrentPromptId('');
        setPromptText('');
      }
      await fetchPromptTemplates(currentKbId);
    } catch (error) {
      console.error('Failed to delete prompt:', error);
    }
  };

  return (
    <div className="card p-4">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full mb-4 text-sm font-medium"
        style={{ color: '#1a1a1a' }}
      >
        <span>配置</span>
        <span className="text-xs" style={{ color: '#8a8a8a' }}>
          {isExpanded ? '收起' : '展开'}
        </span>
      </button>

      {isExpanded && (
        <div className="space-y-6">
          {/* Embedding Display (read-only) */}
          <div>
            <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
              Embedding 模型
            </label>
            <input
              type="text"
              value={currentEmbedding.split('/').pop() || ''}
              disabled
              className="input opacity-60"
              placeholder="选择知识库后显示"
            />
            <p
              className="whitespace-nowrap"
              style={{ color: '#8a8a8a', fontSize: '11px', textAlign: 'center', marginTop: '4px' }}
            >
              （创建知识库时绑定，不可更改）
            </p>
            <p
              className="whitespace-nowrap"
              style={{ color: '#8a8a8a', fontSize: '11px', textAlign: 'center' }}
            >
              LLM 和 Embedding 配置请在左上角设置
            </p>
          </div>

          {/* TopK Slider */}
          <div>
            <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
              Top-K: {topK}
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              className="w-full"
              style={{ accentColor: '#e8365d' }}
            />
            <div className="flex justify-between text-xs" style={{ color: '#8a8a8a' }}>
              <span>1</span>
              <span>10</span>
            </div>
          </div>

          {/* Prompt Template */}
          <div>
            <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
              Prompt 模板
            </label>
            <div className="flex items-center gap-2 mb-2">
              <select
                value={currentPromptId}
                onChange={(e) => setCurrentPromptId(e.target.value)}
                className="select flex-1"
              >
                <option value="">默认</option>
                {promptTemplates.map((prompt) => (
                  <option key={prompt.id} value={prompt.id}>
                    {prompt.name}
                  </option>
                ))}
              </select>
              {currentPromptId && promptTemplates.find(p => p.id === currentPromptId) && (
                <button
                  onClick={(e) => handleDeletePrompt(currentPromptId, e)}
                  className="p-2 rounded-lg transition-colors"
                  style={{ background: '#fee2e2', color: '#ef4444' }}
                  title="删除 Prompt"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="输入自定义 Prompt 模板..."
              className="input min-h-[100px] resize-none"
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleUsePrompt}
                disabled={!promptText.trim()}
                className="btn-primary flex-1"
              >
                使用
              </button>
              <button
                onClick={handleSavePrompt}
                disabled={isSavingPrompt || !currentKbId || !promptText.trim()}
                className="btn-secondary flex-1"
              >
                {isSavingPrompt ? '保存中...' : '保存 Prompt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}