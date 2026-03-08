import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ConfigPanel from '../components/ConfigPanel';
import ChatInterface from '../components/ChatInterface';
import UploadZone from '../components/UploadZone';
import { useAppStore } from '../store/appStore';

export default function ChatPage() {
  const [configCollapsed, setConfigCollapsed] = useState(false);
  const [uploadCollapsed, setUploadCollapsed] = useState(false);
  const { currentKbId } = useAppStore();

  return (
    <div className="flex h-full">
      {/* Left: ConfigPanel */}
      <div
        className="relative"
        style={{
          width: configCollapsed ? '48px' : '288px',
          transition: 'width 0.3s',
        }}
      >
        {/* Collapse Button */}
        <button
          onClick={() => setConfigCollapsed(!configCollapsed)}
          className="absolute -right-3 top-1/2 transform -translate-y-1/2 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
          style={{
            background: '#f5f5f5',
            border: '1px solid #e0e0e0',
            color: '#8a8a8a',
          }}
        >
          {configCollapsed ? (
            <ChevronRight size={14} />
          ) : (
            <ChevronLeft size={14} />
          )}
        </button>

        {/* Config Panel Content */}
        <div className="h-full overflow-hidden">
          {configCollapsed ? (
            <div className="h-full flex items-center justify-center" style={{ background: '#f5f4f0' }}>
              <ChevronRight size={20} style={{ color: '#8a8a8a' }} />
            </div>
          ) : (
            <div className="p-4">
              <ConfigPanel />
            </div>
          )}
        </div>
      </div>

      {/* Middle: ChatInterface */}
      <div className="flex-1 flex flex-col min-w-0" style={{ background: '#ffffff' }}>
        {currentKbId ? (
          <ChatInterface kbId={currentKbId} />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="card p-8 text-center">
              <p className="text-lg mb-2" style={{ color: '#1a1a1a' }}>
                ← 请先从左侧选择或创建知识库
              </p>
              <p className="text-sm" style={{ color: '#8a8a8a' }}>
                创建一个知识库并上传文档，然后开始聊天
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Right: UploadZone */}
      {currentKbId && (
        <div
          className="relative"
          style={{
            width: uploadCollapsed ? '48px' : '320px',
            transition: 'width 0.3s',
          }}
        >
          {/* Collapse Button */}
          <button
            onClick={() => setUploadCollapsed(!uploadCollapsed)}
            className="absolute -left-3 top-1/2 transform -translate-y-1/2 z-10 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
            style={{
              background: '#f5f5f5',
              border: '1px solid #e0e0e0',
              color: '#8a8a8a',
            }}
          >
            {uploadCollapsed ? (
              <ChevronLeft size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>

          {/* Upload Zone Content */}
          <div className="h-full overflow-hidden">
            {uploadCollapsed ? (
              <div className="h-full flex items-center justify-center" style={{ background: '#f5f4f0' }}>
                <ChevronLeft size={20} style={{ color: '#8a8a8a' }} />
              </div>
            ) : (
              <div className="p-4">
                <UploadZone kbId={currentKbId} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}