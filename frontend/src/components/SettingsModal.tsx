import { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';

interface SettingsModalProps {
  onClose: () => void;
}

// Provider configuration
const PROVIDERS = [
  { value: 'siliconflow', label: 'SiliconFlow', baseUrl: 'https://api.siliconflow.cn/v1' },
  { value: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { value: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1' },
  { value: 'minimax', label: 'MiniMax', baseUrl: 'https://api.minimax.chat/v1' },
  { value: 'qwen', label: 'Qwen (阿里云)', baseUrl: 'https://dashscope.aliyuncs.com/api/v1' },
  { value: 'moonshot', label: 'Moonshot (月之暗面)', baseUrl: 'https://api.moonshot.cn/v1' },
  { value: 'ollama', label: 'Ollama (本地)', baseUrl: 'http://localhost:11434' },
  { value: 'huggingface', label: 'HuggingFace (本地)', baseUrl: '' },
];

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'llm' | 'embedding'>('llm');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const {
    availableLLMs,
    availableEmbeddings,
    // LLM state
    llmProvider,
    llmApiKey,
    llmBaseUrl,
    llmModel,
    setLlmProvider,
    setLlmApiKey,
    setLlmBaseUrl,
    setLlmModel,
    // Embedding state
    embeddingProvider,
    embeddingApiKey,
    embeddingBaseUrl,
    embeddingModel,
    setEmbeddingProvider,
    setEmbeddingApiKey,
    setEmbeddingBaseUrl,
    setEmbeddingModel,
    // Actions
    fetchAvailableModels,
    saveLlmConfig,
    saveEmbeddingConfig,
    fetchSystemConfig,
  } = useAppStore();

  // Fetch config and models on mount
  useEffect(() => {
    fetchSystemConfig();
    fetchAvailableModels();
  }, [fetchSystemConfig, fetchAvailableModels]);

  // Handle provider change - update base URL
  const handleLlmProviderChange = (provider: string) => {
    setLlmProvider(provider);
    const providerConfig = PROVIDERS.find((p) => p.value === provider);
    if (providerConfig) {
      setLlmBaseUrl(providerConfig.baseUrl);
    }
    // Auto-select first model for this provider
    const firstModel = availableLLMs.find((m) => m.provider === provider);
    if (firstModel) {
      setLlmModel(firstModel.id);
    }
  };

  const handleEmbeddingProviderChange = (provider: string) => {
    setEmbeddingProvider(provider);
    const providerConfig = PROVIDERS.find((p) => p.value === provider);
    if (providerConfig) {
      setEmbeddingBaseUrl(providerConfig.baseUrl);
    }
    // Auto-select first model for this provider
    const firstModel = availableEmbeddings.find((m) => m.provider === provider);
    if (firstModel) {
      setEmbeddingModel(firstModel.id);
    }
  };

  // Filter models by provider
  const filteredLlmModels = availableLLMs.filter((m) => m.provider === llmProvider);

  const filteredEmbeddingModels = availableEmbeddings.filter(
    (m) => m.provider === embeddingProvider
  );

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      if (activeTab === 'llm') {
        await saveLlmConfig();
      } else {
        await saveEmbeddingConfig();
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ background: 'rgba(0, 0, 0, 0.4)' }}
      onClick={handleOverlayClick}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="card p-6 w-full max-w-lg" style={{ maxHeight: '90vh', overflow: 'auto' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold" style={{ color: '#0a0a0a' }}>
            系统设置
          </h2>
          <button
            onClick={onClose}
            className="text-sm"
            style={{ color: '#8a8a8a' }}
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b mb-4" style={{ borderColor: '#e5e5e5' }}>
          <button
            onClick={() => setActiveTab('llm')}
            className="flex-1 py-2 text-sm font-medium transition-all"
            style={{
              color: activeTab === 'llm' ? '#e8365d' : '#8a8a8a',
              borderBottom: activeTab === 'llm' ? '2px solid #e8365d' : '2px solid transparent',
            }}
          >
            LLM 配置
          </button>
          <button
            onClick={() => setActiveTab('embedding')}
            className="flex-1 py-2 text-sm font-medium transition-all"
            style={{
              color: activeTab === 'embedding' ? '#e8365d' : '#8a8a8a',
              borderBottom: activeTab === 'embedding' ? '2px solid #e8365d' : '2px solid transparent',
            }}
          >
            Embedding 配置
          </button>
        </div>

        {/* LLM Config Tab */}
        {activeTab === 'llm' && (
          <div className="space-y-4">
            {/* Provider */}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                提供商
              </label>
              <select
                value={llmProvider}
                onChange={(e) => handleLlmProviderChange(e.target.value)}
                className="select"
              >
                {PROVIDERS.map((provider) => (
                  <option key={provider.value} value={provider.value}>
                    {provider.label}
                  </option>
                ))}
              </select>
            </div>

            {/* API Key */}
            {(llmProvider === 'siliconflow' ||
              llmProvider === 'openai' ||
              llmProvider === 'deepseek' ||
              llmProvider === 'minimax' ||
              llmProvider === 'qwen' ||
              llmProvider === 'moonshot') && (
              <div>
                <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                  API Key
                </label>
                <input
                  type="password"
                  value={llmApiKey}
                  onChange={(e) => setLlmApiKey(e.target.value)}
                  placeholder="输入 API Key"
                  className="input"
                />
              </div>
            )}

            {/* Base URL */}
            {(llmProvider === 'siliconflow' ||
              llmProvider === 'openai' ||
              llmProvider === 'deepseek' ||
              llmProvider === 'minimax' ||
              llmProvider === 'qwen' ||
              llmProvider === 'moonshot') && (
              <div>
                <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                  Base URL
                </label>
                <input
                  type="text"
                  value={llmBaseUrl}
                  onChange={(e) => setLlmBaseUrl(e.target.value)}
                  placeholder="API 基础地址"
                  className="input"
                />
              </div>
            )}

            {/* Model */}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                模型
              </label>
              <select
                value={llmModel}
                onChange={(e) => setLlmModel(e.target.value)}
                className="select"
              >
                <option value="">选择模型</option>
                {filteredLlmModels.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Embedding Config Tab */}
        {activeTab === 'embedding' && (
          <div className="space-y-4">
            {/* Provider */}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                提供商
              </label>
              <select
                value={embeddingProvider}
                onChange={(e) => handleEmbeddingProviderChange(e.target.value)}
                className="select"
              >
                {PROVIDERS.map((provider) => (
                  <option key={provider.value} value={provider.value}>
                    {provider.label}
                  </option>
                ))}
              </select>
            </div>

            {/* API Key */}
            {(embeddingProvider === 'siliconflow' ||
              embeddingProvider === 'openai' ||
              embeddingProvider === 'deepseek' ||
              embeddingProvider === 'minimax' ||
              embeddingProvider === 'qwen' ||
              embeddingProvider === 'moonshot') && (
              <div>
                <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                  API Key
                </label>
                <input
                  type="password"
                  value={embeddingApiKey}
                  onChange={(e) => setEmbeddingApiKey(e.target.value)}
                  placeholder="输入 API Key"
                  className="input"
                />
              </div>
            )}

            {/* Base URL */}
            {(embeddingProvider === 'siliconflow' ||
              embeddingProvider === 'openai' ||
              embeddingProvider === 'deepseek' ||
              embeddingProvider === 'minimax' ||
              embeddingProvider === 'qwen' ||
              embeddingProvider === 'moonshot') && (
              <div>
                <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                  Base URL
                </label>
                <input
                  type="text"
                  value={embeddingBaseUrl}
                  onChange={(e) => setEmbeddingBaseUrl(e.target.value)}
                  placeholder="API 基础地址"
                  className="input"
                />
              </div>
            )}

            {/* Model */}
            <div>
              <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
                模型
              </label>
              <select
                value={embeddingModel}
                onChange={(e) => setEmbeddingModel(e.target.value)}
                className="select"
              >
                <option value="">选择模型</option>
                {filteredEmbeddingModels.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 btn-secondary"
            disabled={isSaving}
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex-1 btn-primary"
            disabled={isSaving}
          >
            {isSaving ? '保存中...' : saveSuccess ? '已保存 ✓' : '保存配置'}
          </button>
        </div>
      </div>
    </div>
  );
}