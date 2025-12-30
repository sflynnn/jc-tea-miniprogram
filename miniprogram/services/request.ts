/**
 * 网络请求封装服务
 */

import { getCurrentApiConfig, API_PREFIX, RESPONSE_CODE, TOKEN_CONFIG } from "../config/api.js";
import { uiStore } from "../store/index.js";
import type {
  ApiResponse,
  RequestConfig,
  RequestInterceptor,
  CacheItem,
  RequestQueueItem,
} from "../types/api.js";

class RequestService {
  private baseURL: string;
  private timeout: number;
  private interceptors: RequestInterceptor = {};
  private cache: Map<string, CacheItem> = new Map();
  private requestQueue: Map<string, RequestQueueItem[]> = new Map();
  private pendingRequests: Map<string, boolean> = new Map();
  private isShowingTokenExpiredModal: boolean = false; // 防止重复显示登录过期弹窗

  /**
   * 标记错误已处理，避免重复弹窗
   */
  private markErrorHandled(error: any) {
    if (error && typeof error === "object") {
      (error as any).__handled = true;
    }
  }

  constructor() {
    const config = getCurrentApiConfig();
    this.baseURL = config.BASE_URL + API_PREFIX;
    this.timeout = config.TIMEOUT;
    this.setupInterceptors();
  }

  /**
   * 设置拦截器
   */
  private setupInterceptors() {
    // 请求拦截器
    this.interceptors.request = (config: RequestConfig) => {
      // 添加JWT Token
      const token = wx.getStorageSync(TOKEN_CONFIG.STORAGE_KEY);
      if (token) {
        config.header = {
          ...config.header,
          [TOKEN_CONFIG.HEADER_KEY]: `${TOKEN_CONFIG.TOKEN_PREFIX}${token}`,
        };
      }

      // 添加默认Content-Type
      config.header = {
        "Content-Type": "application/json",
        ...config.header,
      };

      return config;
    };

    // 响应拦截器
    this.interceptors.response = (response: any) => {
      const { data } = response;

      // 支持两种后端返回格式：
      // 1) 统一包装：{ success: boolean, code: string, data: any, message?: string }
      // 2) 直接返回资源对象（legacy 或简单接口）
      const looksLikeWrapped =
        data && typeof data === "object" && ("code" in data || "success" in data);

      if (looksLikeWrapped) {
        // 处理业务错误（包装式响应）
        if (!data.success || data.code !== RESPONSE_CODE.SUCCESS) {
          // Token过期处理
          if (data.code === RESPONSE_CODE.UNAUTHORIZED) {
            this.handleTokenExpired();
            const error = new Error(data.message || "登录已过期");
            this.markErrorHandled(error); // 标记新创建的Error对象
            return Promise.reject(error);
          }

          return Promise.reject(new Error(data.message || "请求失败"));
        }

        // 返回包装中的 data 字段以保持向后兼容（调用方期望 ApiResponse 结构）
        return data;
      }

      // 非包装式响应：直接返回原始响应数据（例如后端直接返回资源对象）
      return response.data;
    };

    // 错误拦截器
    this.interceptors.responseError = (error: any) => {
      // 网络错误处理
      if (error.errMsg) {
        if (error.errMsg.includes("timeout")) {
          // 请求超时：由页面层负责提示
        } else if (error.errMsg.includes("url not in domain list")) {
          // 开发环境域名校验错误
          uiStore.showModal({
            title: "开发环境配置提示",
            content: "请在微信开发者工具中勾选'不校验合法域名'选项，或检查API地址配置",
            showCancel: false,
          });
        } else if (error.errMsg.includes("fail")) {
          // 更详细的错误提示（页面层负责展示）
          // 例如：connect / ssl / statusCode 情况可以在页面层决定如何提示
        } else {
          // 其他错误：由页面层负责提示
        }
        this.markErrorHandled(error);
      } else {
        // 没有 errMsg 的错误：由页面层负责提示
        this.markErrorHandled(error);
      }

      return Promise.reject(error);
    };
  }

  /**
   * 处理Token过期
   */
  private handleTokenExpired() {
    // 防止重复显示弹窗
    if (this.isShowingTokenExpiredModal) {
      return;
    }
    this.isShowingTokenExpiredModal = true;

    // 清除本地Token
    wx.removeStorageSync(TOKEN_CONFIG.STORAGE_KEY);
    wx.removeStorageSync(TOKEN_CONFIG.REFRESH_STORAGE_KEY);

    // 检查是否通过扫码进入（有邀请码）
    const inviteCode = wx.getStorageSync("inviteCode");
    if (inviteCode) {
      // 通过扫码进入的用户，不显示登录过期弹窗，直接跳转首页
      this.isShowingTokenExpiredModal = false;
      wx.reLaunch({
        url: "/pages/index/index",
      });
      return;
    }

    // 跳转到登录页
    uiStore
      .showModal({
        title: "提示",
        content: "登录已过期，请重新登录",
        showCancel: false,
      })
      .then(() => {
        // 弹窗关闭后重置标记
        this.isShowingTokenExpiredModal = false;
        wx.navigateTo({
          url: "/pages/login/login",
        });
      });
  }

  /**
   * 生成缓存Key
   */
  private generateCacheKey(config: RequestConfig): string {
    const { url, method = "GET", data } = config;
    return `${method}:${url}:${JSON.stringify(data || {})}`;
  }

  /**
   * 获取缓存数据
   */
  private getCache<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    const now = Date.now();
    if (now > item.expire) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  /**
   * 设置缓存数据
   */
  private setCache<T>(key: string, data: T, cacheTime: number = 5 * 60 * 1000) {
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      expire: Date.now() + cacheTime,
    };
    this.cache.set(key, item);
  }

  /**
   * 生成请求唯一标识
   */
  private generateRequestKey(config: RequestConfig): string {
    // 如果跳过重复检查，添加时间戳确保唯一性
    if (config.skipDuplicateCheck) {
      return `${config.method || "GET"}:${config.url}:${Date.now()}`;
    }
    return `${config.method || "GET"}:${config.url}`;
  }

  /**
   * 处理重复请求
   */
  private handleDuplicateRequest<T>(
    requestKey: string,
    config: RequestConfig
  ): Promise<ApiResponse<T>> {
    return new Promise((resolve, reject) => {
      // 如果已有相同请求在进行中，加入队列
      if (this.pendingRequests.get(requestKey)) {
        const queue = this.requestQueue.get(requestKey) || [];
        queue.push({ config, resolve, reject, timestamp: Date.now() });
        this.requestQueue.set(requestKey, queue);
        return;
      }

      // 标记请求开始
      this.pendingRequests.set(requestKey, true);

      // 执行实际请求
      this.executeRequest<T>(config)
        .then((response) => {
          // 处理队列中的相同请求
          const queue = this.requestQueue.get(requestKey) || [];
          queue.forEach((item) => item.resolve(response));

          // 清理
          this.requestQueue.delete(requestKey);
          this.pendingRequests.delete(requestKey);

          resolve(response);
        })
        .catch((error) => {
          // 处理队列中的相同请求
          const queue = this.requestQueue.get(requestKey) || [];
          queue.forEach((item) => item.reject(error));

          // 清理
          this.requestQueue.delete(requestKey);
          this.pendingRequests.delete(requestKey);

          reject(error);
        });
    });
  }

  /**
   * 执行实际请求
   */
  private executeRequest<T>(config: RequestConfig): Promise<ApiResponse<T>> {
    return new Promise((resolve, reject) => {
      // 显示加载提示（使用自定义 loading）
      if (config.showLoading !== false) {
        uiStore.showLoading(config.loadingText || "加载中...");
      }

      const fullUrl = `${this.baseURL}${config.url}`;
      const requestTimeout = config.timeout || this.timeout;

      wx.request({
        url: fullUrl,
        method: (config.method || "GET") as WechatMiniprogram.RequestOption["method"],
        data: config.data,
        header: config.header,
        timeout: requestTimeout,
        success: (res) => {
          try {
            const response = this.interceptors.response?.(res) || res.data;
            resolve(response);
          } catch (error) {
            reject(error);
          }
        },
        fail: (error: any) => {
          const handledError = this.interceptors.responseError?.(error) || error;
          reject(handledError);
        },
        complete: () => {
          // 隐藏加载提示（使用自定义 loading）
          if (config.showLoading !== false) {
            uiStore.hideLoading();
          }
        },
      });
    });
  }

  /**
   * 统一请求方法
   */
  public async request<T = any>(config: RequestConfig): Promise<ApiResponse<T>> {
    try {
      // 请求前拦截
      const processedConfig = await (this.interceptors.request?.(config) || config);

      // 检查缓存（如果设置了 skipCache，则跳过缓存检查）
      if (
        processedConfig.useCache &&
        !processedConfig.skipCache &&
        processedConfig.method === "GET"
      ) {
        const cacheKey = this.generateCacheKey(processedConfig);
        const cachedData = this.getCache<ApiResponse<T>>(cacheKey);
        if (cachedData) {
          return cachedData;
        }
      }

      // 处理重复请求
      const requestKey = this.generateRequestKey(processedConfig);
      const response = await this.handleDuplicateRequest<T>(requestKey, processedConfig);

      // 设置缓存
      if (processedConfig.useCache && processedConfig.method === "GET") {
        const cacheKey = this.generateCacheKey(processedConfig);
        this.setCache(cacheKey, response, processedConfig.cacheTime);
      }

      return response;
    } catch (error: any) {
      // 显示错误提示
      // 不在请求层自动展示 toast；页面应在 catch 中自行处理错误提示。
      throw error;
    }
  }

  /**
   * GET请求
   */
  public get<T = any>(
    url: string,
    params?: any,
    options?: Partial<RequestConfig>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      url: params ? `${url}?${this.buildQuery(params)}` : url,
      method: "GET",
      ...options,
    });
  }

  /**
   * POST请求
   */
  public post<T = any>(
    url: string,
    data?: any,
    options?: Partial<RequestConfig>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      url,
      method: "POST",
      data,
      ...options,
    });
  }

  /**
   * PUT请求
   */
  public put<T = any>(
    url: string,
    data?: any,
    options?: Partial<RequestConfig>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      url,
      method: "PUT",
      data,
      ...options,
    });
  }

  /**
   * PATCH请求
   */
  public patch<T = any>(
    url: string,
    data?: any,
    options?: Partial<RequestConfig>
  ): Promise<ApiResponse<T>> {
    return this.request<T>({
      url,
      method: "PATCH",
      data,
      ...options,
    });
  }

  /**
   * DELETE请求
   */
  public delete<T = any>(url: string, options?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({
      url,
      method: "DELETE",
      ...options,
    });
  }

  /**
   * 构建查询字符串
   */
  private buildQuery(params: Record<string, any>): string {
    const query = Object.keys(params)
      .filter((key) => params[key] !== undefined && params[key] !== null)
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join("&");
    return query;
  }

  /**
   * 清除所有缓存
   */
  public clearCache(): void {
    this.cache.clear();
  }

  /**
   * 清除指定缓存
   */
  public clearCacheByKey(config: RequestConfig): void {
    const key = this.generateCacheKey(config);
    this.cache.delete(key);
  }
}

// 导出单例实例
export const request = new RequestService();
export default request;
