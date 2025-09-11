/**
 * 认证相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 登录响应数据类型（更新为新的用户数据结构）
export interface LoginResponse {
  user: {
    id: number;
    nickname: string;
    avatarUrl: string;
    realName: string;
    gender: number;
    phone: string;
    email: string;
    status: number;
    currentPoints: number;
    totalPoints: number;
    currentLevel: {
      name: string;
      code: string;
      discountRate: number;
    };
    todayChecked: number;
    continuousCheckinDays: number;
    hasPhone: number;
    hasEmail: number;
  };
  accessToken: string;
  refreshToken: string;
  isNewUser?: boolean; // 是否为新注册用户
}

// 微信登录参数
export interface WechatLoginParams {
  code: string;
  encryptedData: string;
  iv: string;
  userInfo?: {
    nickName?: string;
    avatarUrl?: string;
    gender?: number; // 0-未知，1-男，2-女
  };
}

// 用户状态响应数据类型
export interface UserProfileResponse {
  id: number;
  nickname: string;
  avatarUrl: string;
  realName: string;
  gender: number;
  phone: string;
  email: string;
  status: number;
  currentPoints: number;
  totalPoints: number;
  currentLevel: {
    name: string;
    code: string;
    discountRate: number;
  };
  todayChecked: number;
  continuousCheckinDays: number;
  hasPhone: number;
  hasEmail: number;
}

export class AuthApi {
  /**
   * 微信小程序登录
   */
  static async wechatLogin(params: WechatLoginParams): Promise<ApiResponse<LoginResponse>> {
    return request.post<LoginResponse>("/api/miniprogram/app/auth/login/", params, {
      showLoading: true,
      showError: true,
    });
  }

  /**
   * 获取用户状态信息
   */
  static async getUserProfile(): Promise<ApiResponse<UserProfileResponse>> {
    return request.get<UserProfileResponse>("/api/miniprogram/app/user/profile/", undefined, {
      showLoading: false, // 首页进入不显示加载动画
      showError: false,   // 不自动显示错误，由调用方处理
      useCache: false,    // 状态查询不使用缓存
    });
  }

  /**
   * 退出登录
   */
  static async logout(refreshToken: string): Promise<ApiResponse<{}>> {
    return request.post<{}>("/api/miniprogram/app/auth/logout/", { refreshToken }, {
      showLoading: true,
      showError: true,
    });
  }

  /**
   * 更新用户资料
   */
  static async updateProfile(params: {
    nickname?: string;   // 可选 - 昵称，最大50字符
    realName?: string;   // 可选 - 真实姓名，最大50字符
    gender?: number;     // 可选 - 性别：0-未知，1-男，2-女
    email?: string;      // 可选 - 邮箱地址
  }): Promise<ApiResponse<UserProfileResponse>> {
    return request.put<UserProfileResponse>("/api/miniprogram/app/user/profile/", params, {
      showLoading: false,
      showError: false,
    });
  }
}

export default AuthApi;
