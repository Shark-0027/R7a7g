import request from './request';

export interface KnowledgeBase {
  id: string;
  name: string;
  embedding_model: string;
  embedding_config: string | null;
  default_top_k: number;
  created_at: string;
}

export interface CreateKbParams {
  name: string;
  embedding_model: string;
  embedding_config?: string;
  default_top_k?: number;
}

export interface UploadFileResponse {
  doc_ids: string[];
}

export interface DocumentStatus {
  id: string;
  status: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export const kbApi = {
  createKb: (params: CreateKbParams): Promise<KnowledgeBase> => {
    return request.post('/kb', params);
  },

  listKbs: (): Promise<KnowledgeBase[]> => {
    return request.get('/kb');
  },

  getKb: (kbId: string): Promise<KnowledgeBase> => {
    return request.get(`/kb/${kbId}`);
  },

  deleteKb: (kbId: string): Promise<void> => {
    return request.delete(`/kb/${kbId}`);
  },

  uploadFiles: async (
    kbId: string,
    files: File[],
    onProgress?: (fileId: string, progress: number, status: string) => void
  ): Promise<{ doc_ids: string[] }> => {
    const docIds: string[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append('kb_id', kbId);  // kb_id as Form field
      formData.append('files', file);

      const abortController = new AbortController();

      try {
        onProgress?.(file.name, 0, 'uploading');

        const response = await fetch(`/api/v1/kb/upload`, {
          method: 'POST',
          body: formData,
          headers: {
            'X-Api-Key': localStorage.getItem('api_key') ?? '',
          },
          signal: abortController.signal,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Upload failed');
        }

        const result = await response.json();
        const docId = result.data?.doc_id;

        if (docId) {
          docIds.push(docId);
          onProgress?.(file.name, 100, 'completed');
        }

        return { doc_ids: docIds };
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          throw new Error('Upload cancelled');
        }
        onProgress?.(file.name, 0, 'failed');
        throw error;
      }
    }

    return { doc_ids: docIds };
  },

  fetchWeb: async (kbId: string, url: string): Promise<{ doc_ids: string[] }> => {
    return request.post(`/kb/${kbId}/fetch/web`, { url });
  },

  fetchGithub: async (
    kbId: string,
    repoUrl: string,
    branch: string = 'main'
  ): Promise<{ doc_ids: string[] }> => {
    return request.post(`/kb/${kbId}/fetch/github`, { repo_url: repoUrl, branch });
  },

  getDocumentStatus: async (kbId: string, docId: string): Promise<DocumentStatus> => {
    return request.get(`/kb/${kbId}/documents/${docId}/status`);
  },
};