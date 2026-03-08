import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, MessageCircle } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { kbApi } from '../api/kb';
import CreateKbModal from '../components/CreateKbModal';

export default function KnowledgeBasePage() {
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { knowledgeBases, fetchKnowledgeBases, setKbId } = useAppStore();

  const handleEnterChat = (kbId: string) => {
    setKbId(kbId);
    navigate('/');
  };

  const handleDelete = async (kbId: string, kbName: string) => {
    const confirmed = window.confirm(
      `确定要删除知识库 "${kbName}" 吗？此操作不可恢复。`
    );
    if (!confirmed) return;

    try {
      await kbApi.deleteKb(kbId);
      await fetchKnowledgeBases();
    } catch (error) {
      console.error('Failed to delete knowledge base:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEmbeddingName = (embeddingId: string) => {
    // 从 embedding ID 提取简洁名称
    if (embeddingId.includes('bge-m3')) return 'BGE M3';
    if (embeddingId.includes('bge-large-zh')) return 'BGE Large';
    return embeddingId.split('/').pop() || embeddingId;
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white">知识库管理</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="glass-btn"
        >
          + 新建知识库
        </button>
      </div>

      {/* Knowledge Base Grid */}
      {knowledgeBases.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-white/60">
          <p className="text-lg mb-2">暂无知识库</p>
          <p className="text-sm text-white/40 mb-4">
            点击右上角按钮创建一个新的知识库
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="glass-btn"
          >
            + 新建知识库
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {knowledgeBases.map((kb) => (
            <div
              key={kb.id}
              className="glass-card p-4 flex flex-col"
            >
              {/* KB Info */}
              <div className="flex-1">
                <h3 className="text-lg font-medium text-white mb-2 truncate">
                  {kb.name}
                </h3>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs px-2 py-1 bg-white/20 rounded text-white/80">
                    {getEmbeddingName(kb.embedding_model)}
                  </span>
                </div>
                <p className="text-xs text-white/50">
                  创建于: {formatDate(kb.created_at)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4 pt-4 border-t border-white/10">
                <button
                  onClick={() => handleEnterChat(kb.id)}
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-white/20 text-white hover:bg-white/30 transition-colors"
                >
                  <MessageCircle size={16} />
                  进入聊天
                </button>
                <button
                  onClick={() => handleDelete(kb.id, kb.name)}
                  className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg bg-red-500/20 text-red-300 hover:bg-red-500/30 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateKbModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}