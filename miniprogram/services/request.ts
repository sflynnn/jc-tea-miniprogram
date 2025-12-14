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

      // 处理业务错误
      if (!data.success || data.code !== RESPONSE_CODE.SUCCESS) {
        // Token过期处理
        if (data.code === RESPONSE_CODE.UNAUTHORIZED) {
          this.handleTokenExpired();
          return Promise.reject(new Error(data.message || "登录已过期"));
        }

        return Promise.reject(new Error(data.message || "请求失败"));
      }

      return data;
    };

    // 错误拦截器
    this.interceptors.responseError = (error: any) => {
      console.error("[Request] 请求错误详情:", {
        error: error,
        errMsg: error.errMsg,
        statusCode: error.statusCode,
        data: error.data,
      });

      // 网络错误处理
      if (error.errMsg) {
        if (error.errMsg.includes("timeout")) {
          console.error("[Request] 请求超时");
          wx.showToast({
            title: "请求超时，请重试",
            icon: "none",
            duration: 3000,
          });
        } else if (error.errMsg.includes("url not in domain list")) {
          // 开发环境域名校验错误
          console.error("[Request] 域名不在白名单中");
          wx.showModal({
            title: "开发环境配置提示",
            content: "请在微信开发者工具中勾选'不校验合法域名'选项，或检查API地址配置",
            showCancel: false,
          });
        } else if (error.errMsg.includes("fail")) {
          console.error("[Request] 网络连接失败");
          // 更详细的错误提示
          let errorMsg = "网络连接失败";
          if (error.errMsg.includes("connect")) {
            errorMsg = "无法连接到服务器，请检查网络";
          } else if (error.errMsg.includes("ssl")) {
            errorMsg = "SSL证书验证失败";
          } else if (error.statusCode) {
            errorMsg = `请求失败 (${error.statusCode})`;
          }
          wx.showToast({
            title: errorMsg,
            icon: "none",
            duration: 3000,
          });
        } else {
          // 其他错误
          console.error("[Request] 其他错误:", error.errMsg);
          wx.showToast({
            title: error.errMsg || "请求失败",
            icon: "none",
            duration: 3000,
          });
        }
      } else {
        // 没有errMsg的错误
        console.error("[Request] 未知错误:", error);
        wx.showToast({
          title: "请求失败，请重试",
          icon: "none",
          duration: 3000,
        });
      }

      return Promise.reject(error);
    };
  }

  /**
   * 处理Token过期
   */
  private handleTokenExpired() {
    // 清除本地Token
    wx.removeStorageSync(TOKEN_CONFIG.STORAGE_KEY);
    wx.removeStorageSync(TOKEN_CONFIG.REFRESH_STORAGE_KEY);

    // 跳转到登录页
    wx.showModal({
      title: "提示",
      content: "登录已过期，请重新登录",
      showCancel: false,
      success: () => {
        wx.navigateTo({
          url: "/pages/login/login",
        });
      },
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

      // 添加调试日志
      console.log("[Request] 发起请求:", {
        url: fullUrl,
        method: config.method || "GET",
        timeout: requestTimeout,
        baseURL: this.baseURL,
        path: config.url,
      });

      wx.request({
        url: fullUrl,
        method: (config.method || "GET") as WechatMiniprogram.RequestOption["method"],
        data: config.data,
        header: config.header,
        timeout: requestTimeout,
        success: (res) => {
          console.log("[Request] 请求成功:", {
            url: fullUrl,
            statusCode: res.statusCode,
            data: res.data,
          });
          try {
            const response = this.interceptors.response?.(res) || res.data;
            resolve(response);
          } catch (error) {
            console.error("[Request] 响应处理错误:", error);
            reject(error);
          }
        },
        fail: (error: any) => {
          console.error("[Request] 请求失败:", {
            url: fullUrl,
            error: error,
            errMsg: error.errMsg,
            statusCode: (error as any).statusCode,
          });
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
      if (config.showError !== false) {
        wx.showToast({
          title: error.message || "请求失败",
          icon: "none",
        });
      }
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
