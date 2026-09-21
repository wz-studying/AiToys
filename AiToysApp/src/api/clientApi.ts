/**
 * API客户端配置
 */

// API基础配置 - 支持环境变量切换开发/生产环境
// 开发环境: http://localhost:8080
// 真机测试: http://<电脑IP>:8080 (需要设置 EXPO_PUBLIC_API_URL 环境变量)
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api/v1';
const API_TIMEOUT = 30000; // 30秒超时

// 请求配置接口
interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
}

// 错误类
export class ApiError extends Error {
  code: number;
  errors?: Record<string, string>;

  constructor(code: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.errors = errors;
  }
}

// Token 管理
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

// 创建默认请求头
function createHeaders(additionalHeaders?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...additionalHeaders,
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  return headers;
}

// 核心请求方法
async function request<T>(endpoint: string, config: RequestConfig = {}): Promise<T> {
  const { method = 'GET', headers, body, timeout = API_TIMEOUT } = config;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: createHeaders(headers),
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    // 先检查 HTTP 状态码，再尝试解析 JSON
    if (!response.ok) {
      clearTimeout(timeoutId);
      // 404/501 等"未实现"错误，静默处理让调用方决定是否使用 Mock 数据
      if (response.status === 404 || response.status === 501) {
        throw new ApiError(response.status, 'NOT_IMPLEMENTED');
      }
      // 其他错误，尝试读取响应内容并记录
      let errMsg = `HTTP ${response.status}`;
      try {
        const errData = await response.json();
        errMsg = errData.message || errMsg;
      } catch {
        // 响应不是 JSON，使用默认错误信息
      }
      throw new ApiError(response.status, errMsg);
    }

    // 状态码 ok，解析 JSON
    const data = await response.json();
    clearTimeout(timeoutId);

    if (data.code !== 0) {
      throw new ApiError(data.code || 0, data.message || '请求失败', data.errors);
    }

    return data.data as T;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new ApiError(408, '请求超时');
      }
      throw new ApiError(500, error.message);
    }

    throw new ApiError(500, '网络请求失败');
  }
}

// API请求封装
export const apiClient = {
  get<T>(endpoint: string, params?: Record<string, string | number | undefined>): Promise<T> {
    const queryString = params
      ? '?' + new URLSearchParams(
          Object.fromEntries(
            Object.entries(params as Record<string, string | number | undefined>)
              .filter(([, v]) => v !== undefined && v !== null && v !== '')
          ) as any
        ).toString()
      : '';
    return request<T>(`${endpoint}${queryString}`, { method: 'GET' });
  },

  post<T>(endpoint: string, body?: unknown): Promise<T> {
    return request<T>(endpoint, { method: 'POST', body });
  },

  put<T>(endpoint: string, body?: unknown): Promise<T> {
    return request<T>(endpoint, { method: 'PUT', body });
  },

  patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return request<T>(endpoint, { method: 'PATCH', body });
  },

  delete<T>(endpoint: string): Promise<T> {
    return request<T>(endpoint, { method: 'DELETE' });
  },
};

// 导出配置供其他模块使用
export { API_BASE_URL, API_TIMEOUT };
