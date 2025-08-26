/**
 * 认证相关API接口
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 登录响应数据类型
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    nickname: string;
    avatarUrl: string;
    phone: string | null;
    currentPoints: number;
  };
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
