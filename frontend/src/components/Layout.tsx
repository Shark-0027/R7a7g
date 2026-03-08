import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/appStore';
import CreateKbModal from './CreateKbModal';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const {
    knowledgeBases,
    currentKbId,
    setKbId,
    fetchKnowledgeBases,
    fetchAvailableModels,
  } = useAppStore();

  useEffect(() => {
    fetchAvailableModels();
    fetchKnowledgeBases();
  }, [fetchAvailableModels, fetchKnowledgeBases]);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-[280px] h-screen overflow-y-auto p-4 glass-card rounded-none border-y-0 border-l-0">
        {/* Logo */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">🧠 RAG KB</h1>
        </div>

        {/* Knowledge Base List */}
        <div className="mb-4">
          <h2 className="text-sm text-white/60 mb-2 uppercase tracking-wide">
            知识库
          </h2>
          <div className="space-y-1">
            {knowledgeBases.map((kb) => (
              <button
                key={kb.id}
                onClick={() => setKbId(kb.id)}
                className={`w-full text-left px-3 py-2 rounded-lg transition-all ${
                  currentKbId === kb.id
                    ? 'bg-white/30 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="truncate">{kb.name}</div>
                <div className="text-xs text-white/50 truncate">
                  {kb.embedding_model}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Create New KB Button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="w-full glass-btn mb-6"
        >
          + 新建知识库
        </button>

        {/* Bottom Navigation */}
        <div className="absolute bottom-4 left-4 w-[252px]">
          <nav className="flex gap-2">
            <Link
              to="/"
              className="flex-1 text-center py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-all"
            >
              💬 聊天
            </Link>
            <Link
              to="/kb"
              className="flex-1 text-center py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-all"
            >
              📚 知识库
            </Link>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">{children}</main>

      {/* Create KB Modal */}
      {showCreateModal && (
        <CreateKbModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}