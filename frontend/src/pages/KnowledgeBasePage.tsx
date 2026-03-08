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
    if (embeddingId.includes('bge-m3')) return 'BGE M3';
    if (embeddingId.includes('bge-large-zh')) return 'BGE Large';
    return embeddingId.split('/').pop() || embeddingId;
  };

  return (
    <div className="p-8" style={{ background: '#f5f4f0', minHeight: '100vh' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold" style={{ color: '#0a0a0a' }}>
          知识库管理
        </h1>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">
          + 新建知识库
        </button>
      </div>

      {/* Knowledge Base Grid */}
      {knowledgeBases.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-lg mb-2" style={{ color: '#8a8a8a' }}>
            暂无知识库
          </p>
          <p className="text-sm mb-4" style={{ color: '#8a8a8a' }}>
            点击右上角按钮创建一个新的知识库
          </p>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            + 新建知识库
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {knowledgeBases.map((kb) => (
            <div key={kb.id} className="card p-4 flex flex-col">
              {/* KB Info */}
              <div className="flex-1">
                <h3 className="text-lg font-medium truncate" style={{ color: '#1a1a1a' }}>
                  {kb.name}
                </h3>
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="badge badge-accent"
                  >
                    {getEmbeddingName(kb.embedding_model)}
                  </span>
                </div>
                <p className="text-xs" style={{ color: '#8a8a8a' }}>
                  创建于: {formatDate(kb.created_at)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4 pt-4" style={{ borderTop: '1px solid #ebebeb' }}>
                <button
                  onClick={() => handleEnterChat(kb.id)}
                  className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-colors"
                  style={{
                    background: '#f5f5f5',
                    color: '#1a1a1a',
                  }}
                >
                  <MessageCircle size={16} />
                  进入聊天
                </button>
                <button
                  onClick={() => handleDelete(kb.id, kb.name)}
                  className="flex items-center justify-center gap-1 py-2 px-3 rounded-lg transition-colors"
                  style={{
                    background: '#fef2f2',
                    color: '#ef4444',
                  }}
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