import axios, { type AxiosInstance } from 'axios';

interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

const request: AxiosInstance = axios.create({
  baseURL: '/api/v1',
});

// Request interceptor: attach API key
request.interceptors.request.use(
  (config) => {
    const apiKey = localStorage.getItem('api_key') ?? '';
    if (apiKey) {
      config.headers['X-Api-Key'] = apiKey;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: return response.data.data, throw error if code !== 200
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(request.interceptors.response as any).use(
  (response: { data: ApiResponse }) => {
    const res = response.data;
    if (res.code !== 200) {
      throw new Error(res.message || 'Request failed');
    }
    return res.data;
  },
  (error: Error) => Promise.reject(error)
);

// Custom request methods that return unwrapped data
const requestWithDefaults = {
  get<T = unknown>(url: string, config?: Parameters<typeof axios.get>[1]): Promise<T> {
    return request.get(url, config) as Promise<T>;
  },
  post<T = unknown>(url: string, data?: unknown, config?: Parameters<typeof axios.post>[2]): Promise<T> {
    return request.post(url, data, config) as Promise<T>;
  },
  put<T = unknown>(url: string, data?: unknown, config?: Parameters<typeof axios.put>[2]): Promise<T> {
    return request.put(url, data, config) as Promise<T>;
  },
  delete<T = unknown>(url: string, config?: Parameters<typeof axios.delete>[1]): Promise<T> {
    return request.delete(url, config) as Promise<T>;
  },
};

export default requestWithDefaults;