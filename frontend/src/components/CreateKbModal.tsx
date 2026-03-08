import { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { kbApi } from '../api/kb';

interface CreateKbModalProps {
  onClose: () => void;
}

export default function CreateKbModal({ onClose }: CreateKbModalProps) {
  const [name, setName] = useState('');
  const [embeddingModel, setEmbeddingModel] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { availableEmbeddings, fetchKnowledgeBases } = useAppStore();

  // Auto-select first embedding model if available and none selected
  useEffect(() => {
    if (availableEmbeddings.length > 0 && !embeddingModel) {
      setEmbeddingModel(availableEmbeddings[0].id);
    }
  }, [availableEmbeddings, embeddingModel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !embeddingModel) return;

    setIsSubmitting(true);
    try {
      await kbApi.createKb({
        name: name.trim(),
        embedding_model: embeddingModel,
      });
      await fetchKnowledgeBases();
      onClose();
    } catch (error) {
      console.error('Failed to create KB:', error);
    } finally {
      setIsSubmitting(false);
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
      <div className="card p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4" style={{ color: '#0a0a0a' }}>
          创建知识库
        </h2>

        <form onSubmit={handleSubmit}>
          {/* KB Name */}
          <div className="mb-4">
            <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
              知识库名称
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入知识库名称"
              className="input"
              required
            />
          </div>

          {/* Embedding Model */}
          <div className="mb-4">
            <label className="block text-sm mb-2" style={{ color: '#8a8a8a' }}>
              Embedding 模型
            </label>
            <select
              value={embeddingModel}
              onChange={(e) => setEmbeddingModel(e.target.value)}
              className="select"
              required
            >
              <option value="">选择模型</option>
              {availableEmbeddings.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
            <p className="text-xs mt-2" style={{ color: '#e8365d' }}>
              ⚠️ 选择后不可更改，请谨慎选择
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
              disabled={isSubmitting}
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 btn-primary"
              disabled={isSubmitting || !name.trim() || !embeddingModel}
            >
              {isSubmitting ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}