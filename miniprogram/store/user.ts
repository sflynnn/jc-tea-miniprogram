/**
 * 用户状态管理
 */

import { AuthApi, LoginResponse } from "../services/api/auth";

// 用户信息接口
export interface UserInfo {
  id: number;
  nickname: string;
  avatarUrl: string;
  phone: string | null;
  currentPoints: number;
}

// 用户状态
export interface UserState {
  isLoggedIn: boolean;
  userInfo: UserInfo | null;
  accessToken: string | null;
  refreshToken: string | null;
}

class UserStore {
  private state: UserState = {
    isLoggedIn: false,
    userInfo: null,
    accessToken: null,
    refreshToken: null,
  };

  private listeners: Array<(state: UserState) => void> = [];

  /**
   * 获取当前状态
   */
  getState(): UserState {
    return { ...this.state };
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: UserState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * 通知状态变化
   */
  private notify() {
    this.listeners.forEach((listener) => listener(this.getState()));
  }

  /**
   * 设置用户信息
   */
  setUserInfo(userInfo: UserInfo) {
    this.state.userInfo = userInfo;
    this.notify();
  }

  /**
   * 设置登录状态
   */
  setLoginState(loginData: LoginResponse) {
    this.state.isLoggedIn = true;
    this.state.userInfo = loginData.user;
    this.state.accessToken = loginData.accessToken;
    this.state.refreshToken = loginData.refreshToken;

    // 保存到本地存储
    this.saveToStorage();
    this.notify();
  }

  /**
   * 登出
   */
  logout() {
    this.state.isLoggedIn = false;
    this.state.userInfo = null;
    this.state.accessToken = null;
    this.state.refreshToken = null;

    // 清除本地存储
    this.clearStorage();
    this.notify();
  }

  /**
   * 保存到本地存储
   */
  private saveToStorage() {
    try {
      wx.setStorageSync("userInfo", this.state.userInfo);
      wx.setStorageSync("accessToken", this.state.accessToken);
      wx.setStorageSync("refreshToken", this.state.refreshToken);
      wx.setStorageSync("isLoggedIn", this.state.isLoggedIn);
    } catch (error) {
      console.error("保存用户信息失败:", error);
    }
  }

  /**
   * 从本地存储恢复
   */
  loadFromStorage() {
    try {
      const userInfo = wx.getStorageSync("userInfo");
      const accessToken = wx.getStorageSync("accessToken");
      const refreshToken = wx.getStorageSync("refreshToken");
      const isLoggedIn = wx.getStorageSync("isLoggedIn");

      if (userInfo && accessToken && isLoggedIn) {
        this.state.userInfo = userInfo;
        this.state.accessToken = accessToken;
        this.state.refreshToken = refreshToken;
        this.state.isLoggedIn = isLoggedIn;
        this.notify();
      }
    } catch (error) {
      console.error("恢复用户信息失败:", error);
    }
  }

  /**
   * 清除本地存储
   */
  private clearStorage() {
    try {
      wx.removeStorageSync("userInfo");
      wx.removeStorageSync("accessToken");
      wx.removeStorageSync("refreshToken");
      wx.removeStorageSync("isLoggedIn");
    } catch (error) {
      console.error("清除用户信息失败:", error);
    }
  }

  /**
   * 获取访问令牌
   */
  getAccessToken(): string | null {
    return this.state.accessToken;
  }

  /**
   * 检查是否已登录
   */
  isLoggedIn(): boolean {
    return this.state.isLoggedIn;
  }
}

// 导出单例实例
export const userStore = new UserStore();
export default userStore;
