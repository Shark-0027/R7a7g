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
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleOverlayClick}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="glass-card p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold text-white mb-4">创建知识库</h2>

        <form onSubmit={handleSubmit}>
          {/* KB Name */}
          <div className="mb-4">
            <label className="block text-white/80 mb-2 text-sm">
              知识库名称
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入知识库名称"
              className="glass-input"
              required
            />
          </div>

          {/* Embedding Model */}
          <div className="mb-4">
            <label className="block text-white/80 mb-2 text-sm">
              Embedding 模型
            </label>
            <select
              value={embeddingModel}
              onChange={(e) => setEmbeddingModel(e.target.value)}
              className="glass-input"
              required
            >
              <option value="">选择模型</option>
              {availableEmbeddings.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
            <p className="text-yellow-400 text-xs mt-2">
              ⚠️ 选择后不可更改，请谨慎选择
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 glass-btn"
              disabled={isSubmitting}
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 glass-btn bg-white/30"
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