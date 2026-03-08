import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppStore } from '../store/appStore';
import CreateKbModal from './CreateKbModal';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const location = useLocation();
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
    <div className="flex min-h-screen" style={{ background: '#f5f4f0' }}>
      {/* Sidebar */}
      <aside
        className="h-screen overflow-y-auto flex flex-col"
        style={{
          width: '224px',
          background: '#ffffff',
          borderRight: '1px solid #e8e8e8',
        }}
      >
        {/* Logo */}
        <div className="p-4 border-b flex justify-center" style={{ borderColor: '#ebebeb' }}>
          <h1 className="text-lg font-semibold" style={{ color: '#0a0a0a' }}>
            R7A7G
          </h1>
        </div>

        {/* Knowledge Base List */}
        <div className="flex-1 p-4">
          <h2
            className="text-xs font-medium mb-2 uppercase tracking-wide"
            style={{ color: '#8a8a8a' }}
          >
            知识库
          </h2>
          <div className="space-y-1">
            {knowledgeBases.map((kb) => (
              <button
                key={kb.id}
                onClick={() => setKbId(kb.id)}
                className="w-full text-left px-3 py-2 rounded-lg transition-all text-sm"
                style={{
                  background: currentKbId === kb.id ? '#fde8ec' : 'transparent',
                  color: currentKbId === kb.id ? '#e8365d' : '#1a1a1a',
                  fontWeight: currentKbId === kb.id ? '600' : '400',
                }}
              >
                <div className="truncate">{kb.name}</div>
                <div
                  className="text-xs truncate"
                  style={{ color: currentKbId === kb.id ? '#e8365d' : '#8a8a8a' }}
                >
                  {kb.embedding_model.split('/').pop()}
                </div>
              </button>
            ))}
          </div>

          {/* Create New KB Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full mt-4 btn-secondary"
          >
            + 新建知识库
          </button>
        </div>

        {/* Bottom Navigation */}
        <div
          className="p-4 border-t flex gap-2"
          style={{ borderColor: '#ebebeb' }}
        >
          <Link
            to="/"
            className="flex-1 text-center py-2 rounded-lg text-sm transition-all"
            style={{
              background: location.pathname === '/' ? '#f5f5f5' : 'transparent',
              color: location.pathname === '/' ? '#e8365d' : '#8a8a8a',
              fontWeight: location.pathname === '/' ? '600' : '400',
            }}
          >
            聊天
          </Link>
          <Link
            to="/kb"
            className="flex-1 text-center py-2 rounded-lg text-sm transition-all"
            style={{
              background: location.pathname === '/kb' ? '#f5f5f5' : 'transparent',
              color: location.pathname === '/kb' ? '#e8365d' : '#8a8a8a',
              fontWeight: location.pathname === '/kb' ? '600' : '400',
            }}
          >
            知识库
          </Link>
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