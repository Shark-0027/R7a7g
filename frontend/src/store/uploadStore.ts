import { create } from 'zustand';

export interface UploadingFile {
  id: string;
  file: File;
  progress: number;
  docId?: string;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';
  error?: string;
  abortController?: AbortController;
}

interface UploadState {
  files: UploadingFile[];
  addFile: (file: File) => string;
  updateFile: (id: string, updates: Partial<UploadingFile>) => void;
  removeFile: (id: string) => void;
  clearCompletedFiles: () => void;
  getFile: (id: string) => UploadingFile | undefined;
}

const generateId = (): string => {
  return `file_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

export const useUploadStore = create<UploadState>((set, get) => ({
  files: [],

  addFile: (file: File): string => {
    const id = generateId();
    const uploadingFile: UploadingFile = {
      id,
      file,
      progress: 0,
      status: 'pending',
    };
    set((state) => ({
      files: [...state.files, uploadingFile],
    }));
    return id;
  },

  updateFile: (id: string, updates: Partial<UploadingFile>) => {
    set((state) => ({
      files: state.files.map((f) =>
        f.id === id ? { ...f, ...updates } : f
      ),
    }));
  },

  removeFile: (id: string) => {
    const file = get().files.find((f) => f.id === id);
    if (file?.abortController) {
      file.abortController.abort();
    }
    set((state) => ({
      files: state.files.filter((f) => f.id !== id),
    }));
  },

  clearCompletedFiles: () => {
    set((state) => ({
      files: state.files.filter((f) => f.status !== 'completed'),
    }));
  },

  getFile: (id: string): UploadingFile | undefined => {
    return get().files.find((f) => f.id === id);
  },
}));