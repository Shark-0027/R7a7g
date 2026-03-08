import request from './request';

export interface PromptTemplate {
  id: string;
  kb_id: string;
  name: string;
  template_content: string;
  is_default: boolean;
  created_at: string;
}

export interface SavePromptParams {
  name: string;
  template_content: string;
  is_default?: boolean;
}

export const promptsApi = {
  savePrompt: (
    kbId: string,
    name: string,
    templateContent: string,
    isDefault: boolean = false
  ): Promise<PromptTemplate> => {
    return request.post('/prompts', {
      kb_id: kbId,
      name,
      template_content: templateContent,
      is_default: isDefault,
    });
  },

  listPrompts: (kbId: string): Promise<PromptTemplate[]> => {
    return request.get(`/prompts/list?kb_id=${encodeURIComponent(kbId)}`);
  },

  getPrompt: (promptId: string): Promise<PromptTemplate> => {
    return request.get(`/prompts/${promptId}`);
  },

  updatePrompt: (
    promptId: string,
    updates: Partial<SavePromptParams>
  ): Promise<PromptTemplate> => {
    return request.put(`/prompts/${promptId}`, updates);
  },

  deletePrompt: (promptId: string): Promise<void> => {
    return request.delete(`/prompts/${promptId}`);
  },
};