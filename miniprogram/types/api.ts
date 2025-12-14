/**
 * API相关类型定义
 */

// 基础响应结构
export interface ApiResponse<T = any> {
  code: string;
  message: string;
  data: T;
  success: boolean;
  timestamp?: number; // 可选的时间戳字段
}

// 分页数据结构
export interface PaginationData<T = any> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

// 请求配置接口
export interface RequestConfig {
  url: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  data?: any;
  header?: Record<string, string>;
  timeout?: number;
  showLoading?: boolean;
  loadingText?: string; // 自定义 loading 文字
  showError?: boolean;
  useCache?: boolean;
  cacheTime?: number;
  skipDuplicateCheck?: boolean; // 跳过重复请求检查，用于强制刷新等场景
  skipCache?: boolean; // 跳过缓存检查，用于强制刷新等场景
}

// 请求拦截器接口
export interface RequestInterceptor {
  request?: (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
  requestError?: (error: any) => any;
  response?: (response: any) => any | Promise<any>;
  responseError?: (error: any) => any | Promise<any>;
}

// 缓存项接口
export interface CacheItem<T = any> {
  data: T;
  timestamp: number;
  expire: number;
}

// 请求队列项接口
export interface RequestQueueItem {
  config: RequestConfig;
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
  timestamp: number;
}

// 基础业务类型（待根据实际API文档补充）
// 示例：
// export interface User {
//   id: number;
//   username: string;
// }
