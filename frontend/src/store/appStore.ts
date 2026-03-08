import { create } from 'zustand';
import request from '../api/request';

interface ModelListResponse {
  llms: ModelInfo[];
  embeddings: ModelInfo[];
}

interface ModelInfo {
  id: string;
  name: string;
  provider: string;
}

interface KnowledgeBase {
  id: string;
  name: string;
  embedding_model: string;
  embedding_config: string | null;
  default_top_k: number;
  created_at: string;
}

interface PromptTemplate {
  id: string;
  kb_id: string;
  name: string;
  template_content: string;
  is_default: boolean;
  created_at: string;
}

interface AppState {
  // State
  currentKbId: string;
  currentLLM: string;
  currentEmbedding: string;
  topK: number;
  currentPromptId: string;
  availableLLMs: ModelInfo[];
  availableEmbeddings: ModelInfo[];
  promptTemplates: PromptTemplate[];
  knowledgeBases: KnowledgeBase[];

  // Actions
  setKbId: (id: string) => Promise<void>;
  setLLM: (model: string) => void;
  setTopK: (k: number) => void;
  setCurrentPromptId: (id: string) => void;
  fetchAvailableModels: () => Promise<void>;
  fetchKnowledgeBases: () => Promise<void>;
  fetchPromptTemplates: (kbId: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  currentKbId: '',
  currentLLM: 'Qwen/Qwen2.5-7B-Instruct',
  currentEmbedding: '',
  topK: 5,
  currentPromptId: '',
  availableLLMs: [],
  availableEmbeddings: [],
  promptTemplates: [],
  knowledgeBases: [],

  // Actions
  setKbId: async (id: string) => {
    const { knowledgeBases } = get();
    let embeddingModel = '';

    if (id) {
      // Find the knowledge base and get its embedding model
      const kb = knowledgeBases.find((kb) => kb.id === id);
      if (kb) {
        embeddingModel = kb.embedding_model;
      }
    }

    set({ currentKbId: id, currentEmbedding: embeddingModel });
  },

  setLLM: (model: string) => {
    set({ currentLLM: model });
  },

  setTopK: (k: number) => {
    set({ topK: k });
  },

  setCurrentPromptId: (id: string) => {
    set({ currentPromptId: id });
  },

  fetchAvailableModels: async () => {
    try {
      const data = await request.get<ModelListResponse>('/models/list');
      set({
        availableLLMs: data.llms,
        availableEmbeddings: data.embeddings,
      });
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  },

  fetchKnowledgeBases: async () => {
    try {
      const data = await request.get<KnowledgeBase[]>('/kb');
      set({ knowledgeBases: data });
    } catch (error) {
      console.error('Failed to fetch knowledge bases:', error);
    }
  },

  fetchPromptTemplates: async (kbId: string) => {
    if (!kbId) {
      set({ promptTemplates: [] });
      return;
    }
    try {
      const data = await request.get<PromptTemplate[]>(`/prompts/list?kb_id=${kbId}`);
      set({ promptTemplates: data });
    } catch (error) {
      console.error('Failed to fetch prompts:', error);
    }
  },
}));