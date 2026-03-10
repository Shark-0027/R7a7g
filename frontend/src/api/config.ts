import request from './request';

export interface SystemConfig {
  // LLM Configuration
  llm_provider: string;
  llm_api_key: string;
  llm_base_url: string;
  llm_model: string;
  // Embedding Configuration
  embedding_provider: string;
  embedding_api_key: string;
  embedding_base_url: string;
  embedding_model: string;
  // API Key
  api_key: string;
}

export const configApi = {
  getConfig: () => request.get<SystemConfig>('/config'),

  updateConfig: (key: string, value: string) =>
    request.put<Record<string, string>>('/config', { key, value }),
};