/**
 * API统一响应结构
 */

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

// 列表接口的载荷：apiClient 已拆掉外层 data，业务代码直接拿 list/total/page/pageSize。
export interface ApiListResponse<T = unknown> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: number;
  message: string;
  errors?: Record<string, string>;
}
