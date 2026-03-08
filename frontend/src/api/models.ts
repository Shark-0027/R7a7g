import request from './request';

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
}

export interface ModelListResponse {
  llms: ModelInfo[];
  embeddings: ModelInfo[];
}

export const getModelList = (): Promise<ModelListResponse> => {
  return request.get('/models/list');
};