import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { kbApi } from '../api/kb';
import { useUploadStore } from '../store/uploadStore';
import type { UploadingFile } from '../store/uploadStore';

interface UploadZoneProps {
  kbId: string;
}

type TabType = 'file' | 'web' | 'github';

export default function UploadZone({ kbId }: UploadZoneProps) {
  const [activeTab, setActiveTab] = useState<TabType>('file');
  const [webUrl, setWebUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [isLoading, setIsLoading] = useState(false);

  const { files, addFile, updateFile, removeFile } = useUploadStore();

  const handleFileUpload = useCallback(
    async (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        const fileId = addFile(file);
        updateFile(fileId, { status: 'uploading' });

        try {
          const formData = new FormData();
          formData.append('kb_id', kbId);
          formData.append('files', file);

          const response = await fetch(`/api/v1/kb/upload`, {
            method: 'POST',
            body: formData,
            headers: {
              'X-Api-Key': localStorage.getItem('api_key') ?? '',
            },
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Upload failed');
          }

          const result = await response.json();
          const docId = result.data?.[0];

          updateFile(fileId, {
            status: 'processing',
            docId,
            progress: 100,
          });

          // Poll for processing status
          if (docId) {
            await pollDocumentStatus(fileId, kbId, docId);
          }
        } catch (error) {
          updateFile(fileId, {
            status: 'failed',
            error: (error as Error).message,
          });
        }
      }
    },
    [kbId, addFile, updateFile]
  );

  const pollDocumentStatus = async (
    fileId: string,
    kbId: string,
    docId: string
  ) => {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      try {
        const status = await kbApi.getDocumentStatus(kbId, docId);

        if (status.status === 'completed') {
          updateFile(fileId, { status: 'completed' });
          break;
        } else if (status.status === 'failed') {
          updateFile(fileId, {
            status: 'failed',
            error: status.error_message || 'Processing failed',
          });
          break;
        }
      } catch (error) {
        console.error('Failed to poll status:', error);
      }
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFileUpload,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
        '.docx',
      ],
      'text/markdown': ['.md'],
    },
    multiple: true,
  });

  const handleWebFetch = async () => {
    if (!webUrl.trim()) return;
    setIsLoading(true);
    try {
      await kbApi.fetchWeb(kbId, webUrl.trim());
      setWebUrl('');
      alert('网页抓取成功！');
    } catch (error) {
      alert('抓取失败: ' + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithubFetch = async () => {
    if (!githubUrl.trim()) return;
    setIsLoading(true);
    try {
      await kbApi.fetchGithub(kbId, githubUrl.trim(), githubBranch);
      setGithubUrl('');
      alert('GitHub 仓库抓取成功！');
    } catch (error) {
      alert('抓取失败: ' + (error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const kbFiles = files;

  const statusColors: Record<UploadingFile['status'], string> = {
    pending: '#8a8a8a',
    uploading: '#3b82f6',
    processing: '#f59e0b',
    completed: '#22c55e',
    failed: '#ef4444',
  };

  const statusLabels: Record<UploadingFile['status'], string> = {
    pending: '等待中',
    uploading: '上传中',
    processing: '处理中',
    completed: '完成',
    failed: '失败',
  };

  return (
    <div className="card p-4">
      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(['file', 'web', 'github'] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-3 py-1.5 rounded-lg text-sm transition-all"
            style={{
              background: activeTab === tab ? '#f5f5f5' : 'transparent',
              color: activeTab === tab ? '#1a1a1a' : '#8a8a8a',
              fontWeight: activeTab === tab ? '500' : '400',
            }}
          >
            {tab === 'file' && '📁 本地文件'}
            {tab === 'web' && '🌐 网页URL'}
            {tab === 'github' && '🐙 GitHub'}
          </button>
        ))}
      </div>

      {/* File Tab */}
      {activeTab === 'file' && (
        <div>
          <div
            {...getRootProps()}
            className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all"
            style={{
              borderColor: isDragActive ? '#e8365d' : '#e0e0e0',
              background: isDragActive ? '#fde8ec' : '#f7f7f7',
            }}
          >
            <input {...getInputProps()} />
            <p style={{ color: '#8a8a8a' }}>
              {isDragActive ? '拖放文件到这里...' : '拖放文件或点击选择文件'}
            </p>
            <p className="text-sm mt-1" style={{ color: '#8a8a8a' }}>
              支持 PDF, DOCX, MD 格式
            </p>
          </div>

          {/* File List */}
          {kbFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              {kbFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ background: '#f7f7f7' }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ color: '#1a1a1a' }}>
                      {file.file.name}
                    </div>
                    <div className="text-xs" style={{ color: '#8a8a8a' }}>
                      {(file.file.size / 1024).toFixed(1)} KB
                    </div>
                    {/* Progress bar */}
                    {file.status === 'uploading' && (
                      <div className="mt-1 h-1 rounded overflow-hidden" style={{ background: '#e0e0e0' }}>
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${file.progress}%`,
                            background: statusColors[file.status],
                          }}
                        />
                      </div>
                    )}
                  </div>
                  <span
                    className="text-xs px-2 py-1 rounded"
                    style={{
                      background: statusColors[file.status] + '20',
                      color: statusColors[file.status],
                    }}
                  >
                    {statusLabels[file.status]}
                  </span>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="text-sm"
                    style={{ color: '#8a8a8a' }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Web Tab */}
      {activeTab === 'web' && (
        <div>
          <input
            type="url"
            value={webUrl}
            onChange={(e) => setWebUrl(e.target.value)}
            placeholder="输入网页 URL"
            className="input mb-3"
          />
          <button
            onClick={handleWebFetch}
            disabled={isLoading || !webUrl.trim()}
            className="btn-primary w-full"
          >
            {isLoading ? '抓取中...' : '抓取网页'}
          </button>
        </div>
      )}

      {/* GitHub Tab */}
      {activeTab === 'github' && (
        <div>
          <input
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="输入 GitHub 仓库 URL"
            className="input mb-3"
          />
          <input
            type="text"
            value={githubBranch}
            onChange={(e) => setGithubBranch(e.target.value)}
            placeholder="分支 (默认: main)"
            className="input mb-3"
          />
          <button
            onClick={handleGithubFetch}
            disabled={isLoading || !githubUrl.trim()}
            className="btn-primary w-full"
          >
            {isLoading ? '抓取中...' : '抓取仓库'}
          </button>
        </div>
      )}
    </div>
  );
}