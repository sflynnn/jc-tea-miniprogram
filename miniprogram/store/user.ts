import { observable, action } from "mobx-miniprogram";

export const userStore = observable({
  // 严格对齐最新 user 结构
  user: null as null | {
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
  },
  isLoggedIn: false,

  // 鉴权字段（仅 tokens）
  accessToken: "" as string,
  refreshToken: "" as string,

  setUser: action(function (
    this: any,
    payload: {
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
    }
  ) {
    this.user = payload;
    this.isLoggedIn = true;
  }),

  setAuth: action(function (
    this: any,
    payload: {
      accessToken: string;
      refreshToken: string;
    }
  ) {
    this.accessToken = payload.accessToken;
    this.refreshToken = payload.refreshToken;
  }),

  clearUser: action(function (this: any) {
    this.user = null;
    this.isLoggedIn = false;
    this.accessToken = "";
    this.refreshToken = "";
  }),
});
