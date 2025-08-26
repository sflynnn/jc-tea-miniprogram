/**
 * 认证相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 登录响应数据类型（严格对齐最新提供的结构）
export interface LoginResponse {
  user: {
    userId: number;
    nickname: string;
    currentLevel: string;
    levelOrder: number;
    currentPoints: number;
    totalPoints: number;
    usedPoints: number;
    totalCheckinDays: number;
    continuousCheckinDays: number;
    lastCheckinDate: string | null;
    discountRate: number;
    isNewUser: number;
    lastLoginTime: string;
    status: string;
  };
  accessToken: string;
  refreshToken: string;
}

// 微信登录参数
export interface WechatLoginParams {
  code: string;
}

export class AuthApi {
  /**
   * 微信小程序登录
   */
  static async wechatLogin(
    params: WechatLoginParams
  ): Promise<ApiResponse<LoginResponse>> {
    return request.post<LoginResponse>(
      "/api/miniprogram/app/auth/login/",
      params,
      {
        showLoading: true,
        showError: true,
      }
    );
  }
}

export default AuthApi;
