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
        className={`relative transition-all duration-300 ${
          configCollapsed ? 'w-12' : 'w-72'
        }`}
      >
        {/* Collapse Button */}
        <button
          onClick={() => setConfigCollapsed(!configCollapsed)}
          className="absolute -right-3 top-1/2 transform -translate-y-1/2 z-10 w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors"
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
            <div className="h-full flex items-center justify-center">
              <ChevronRight className="text-white/40" size={20} />
            </div>
          ) : (
            <ConfigPanel />
          )}
        </div>
      </div>

      {/* Middle: ChatInterface */}
      <div className="flex-1 flex flex-col min-w-0">
        {currentKbId ? (
          <ChatInterface kbId={currentKbId} />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="glass-card p-8 text-center text-white/70 max-w-md">
              <p className="text-lg mb-2">← 请先从左侧选择或创建知识库</p>
              <p className="text-sm text-white/50">
                创建一个知识库并上传文档，然后开始聊天
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Right: UploadZone */}
      {currentKbId && (
        <div
          className={`relative transition-all duration-300 ${
            uploadCollapsed ? 'w-12' : 'w-80'
          }`}
        >
          {/* Collapse Button */}
          <button
            onClick={() => setUploadCollapsed(!uploadCollapsed)}
            className="absolute -left-3 top-1/2 transform -translate-y-1/2 z-10 w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-white hover:bg-white/30 transition-colors"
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
              <div className="h-full flex items-center justify-center">
                <ChevronLeft className="text-white/40" size={20} />
              </div>
            ) : (
              <UploadZone kbId={currentKbId} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}