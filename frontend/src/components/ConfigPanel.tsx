import { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { promptsApi } from '../api/prompts';

export default function ConfigPanel() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [promptText, setPromptText] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);

  const {
    currentKbId,
    currentLLM,
    currentEmbedding,
    topK,
    currentPromptId,
    availableLLMs,
    promptTemplates,
    setLLM,
    setTopK,
    setCurrentPromptId,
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

  return (
    <div className="glass-card p-4">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full text-white mb-4"
      >
        <span className="font-medium">⚙️ 配置</span>
        <span className="text-xs">{isExpanded ? '▼' : '▶'}</span>
      </button>

      {isExpanded && (
        <div className="space-y-4">
          {/* LLM Selection */}
          <div>
            <label className="block text-white/70 text-sm mb-2">LLM 模型</label>
            <select
              value={currentLLM}
              onChange={(e) => setLLM(e.target.value)}
              className="glass-input"
            >
              {availableLLMs.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          {/* Embedding Display (disabled) */}
          <div>
            <label className="block text-white/70 text-sm mb-2">
              Embedding 模型
            </label>
            <input
              type="text"
              value={currentEmbedding}
              disabled
              className="glass-input opacity-60"
              placeholder="选择知识库后显示"
            />
            <p className="text-white/50 text-xs mt-1">
              Embedding 模型在创建知识库时绑定，不可更改
            </p>
          </div>

          {/* TopK Slider */}
          <div>
            <label className="block text-white/70 text-sm mb-2">
              Top-K: {topK}
            </label>
            <input
              type="range"
              min={1}
              max={10}
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              className="w-full accent-white"
            />
            <div className="flex justify-between text-xs text-white/50">
              <span>1</span>
              <span>10</span>
            </div>
          </div>

          {/* Prompt Template */}
          <div>
            <label className="block text-white/70 text-sm mb-2">
              Prompt 模板
            </label>
            <select
              value={currentPromptId}
              onChange={(e) => setCurrentPromptId(e.target.value)}
              className="glass-input mb-2"
            >
              <option value="">默认</option>
              {promptTemplates.map((prompt) => (
                <option key={prompt.id} value={prompt.id}>
                  {prompt.name}
                </option>
              ))}
            </select>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="输入自定义 Prompt 模板..."
              className="glass-input min-h-[100px] resize-none"
            />
            <button
              onClick={handleSavePrompt}
              disabled={isSavingPrompt || !currentKbId || !promptText.trim()}
              className="glass-btn mt-2 w-full disabled:opacity-50"
            >
              {isSavingPrompt ? '保存中...' : '保存 Prompt'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}