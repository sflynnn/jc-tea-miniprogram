import { observable, action } from "mobx-miniprogram";

// 持久化存储的key
const USER_STORAGE_KEY = "user_data";
const AUTH_STORAGE_KEY = "auth_tokens";

// 从本地存储加载数据
function loadFromStorage() {
  try {
    const userData = wx.getStorageSync(USER_STORAGE_KEY);
    const authData = wx.getStorageSync(AUTH_STORAGE_KEY);

    // 优先从authData读取，如果不存在则从单独的key读取（兼容性处理）
    let accessToken = authData?.accessToken || wx.getStorageSync("accessToken") || "";
    let refreshToken = authData?.refreshToken || wx.getStorageSync("refreshToken") || "";

    return {
      user: userData || null,
      isLoggedIn: !!userData && !!accessToken,
      accessToken: accessToken,
      refreshToken: refreshToken,
    };
  } catch (error) {
    console.warn("Failed to load user data from storage:", error);
    return {
      user: null,
      isLoggedIn: false,
      accessToken: "",
      refreshToken: "",
    };
  }
}

// 保存数据到本地存储
function saveToStorage(user: any, tokens: { accessToken: string; refreshToken: string }) {
  try {
    if (user) {
      wx.setStorageSync(USER_STORAGE_KEY, user);
    } else {
      wx.removeStorageSync(USER_STORAGE_KEY);
    }

    if (tokens.accessToken || tokens.refreshToken) {
      // 保存完整token对象（用于userStore内部管理）
      wx.setStorageSync(AUTH_STORAGE_KEY, tokens);
      // 单独保存accessToken（供request服务使用）
      wx.setStorageSync("accessToken", tokens.accessToken);
      wx.setStorageSync("refreshToken", tokens.refreshToken);
    } else {
      wx.removeStorageSync(AUTH_STORAGE_KEY);
      wx.removeStorageSync("accessToken");
      wx.removeStorageSync("refreshToken");
    }
  } catch (error) {
    console.error("Failed to save user data to storage:", error);
  }
}

const initialState = loadFromStorage();

export const userStore = observable({
  // 根据实际API返回更新用户数据结构
  user: initialState.user as null | {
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
    birthday?: string;
    province?: string;
    city?: string;
    district?: string;
    areaCode?: string; // 6位行政区划码

    // 金额字段（支持字符串和数字类型）
    accountBalance: string | number;
    totalRecharge: string | number;
    totalConsumption: string | number;
    totalOrders: number;
    avgOrderAmount: string | number;
    balanceStatus: "empty" | "low" | "normal" | "high";
    consumptionLevel: "bronze" | "silver" | "gold" | "platinum";

    // 时间字段
    firstOrderTime?: string;
    lastOrderTime?: string;
    lastRechargeTime?: string;
  },
  isLoggedIn: initialState.isLoggedIn,

  // 鉴权字段（仅 tokens）
  accessToken: initialState.accessToken,
  refreshToken: initialState.refreshToken,

  setUser: action(function (
    this: any,
    payload: {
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
      birthday?: string;
      province?: string;
      city?: string;
      district?: string;
      areaCode?: string; // 6位行政区划码

      // 金额字段（支持字符串和数字类型）
      accountBalance: string | number;
      totalRecharge: string | number;
      totalConsumption: string | number;
      totalOrders: number;
      avgOrderAmount: string | number;
      balanceStatus: "empty" | "low" | "normal" | "high";
      consumptionLevel: "bronze" | "silver" | "gold" | "platinum";

      // 时间字段
      firstOrderTime?: string;
      lastOrderTime?: string;
      lastRechargeTime?: string;
    }
  ) {
    this.user = payload;
    this.isLoggedIn = true;
    // 保存到本地存储
    saveToStorage(payload, { accessToken: this.accessToken, refreshToken: this.refreshToken });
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
    // 保存到本地存储
    saveToStorage(this.user, payload);
  }),

  // 更新用户信息（部分字段）
  updateUser: action(function (
    this: any,
    payload: Partial<{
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
      birthday?: string;
      province?: string;
      city?: string;
      district?: string;
      areaCode?: string; // 6位行政区划码

      // 金额字段（支持字符串和数字类型）
      accountBalance: string | number;
      totalRecharge: string | number;
      totalConsumption: string | number;
      totalOrders: number;
      avgOrderAmount: string | number;
      balanceStatus: "empty" | "low" | "normal" | "high";
      consumptionLevel: "bronze" | "silver" | "gold" | "platinum";

      // 时间字段
      firstOrderTime: string;
      lastOrderTime: string;
      lastRechargeTime: string;
    }>
  ) {
    if (this.user) {
      this.user = { ...this.user, ...payload };
      // 保存到本地存储
      saveToStorage(this.user, { accessToken: this.accessToken, refreshToken: this.refreshToken });
    }
  }),

  clearUser: action(function (this: any) {
    this.user = null;
    this.isLoggedIn = false;
    this.accessToken = "";
    this.refreshToken = "";
    // 清除本地存储
    saveToStorage(null, { accessToken: "", refreshToken: "" });
  }),

  // 检查登录状态是否有效
  checkAuthStatus: action(function (this: any) {
    const isValid = !!(this.user && this.accessToken);
    if (!isValid && this.isLoggedIn) {
      this.clearUser();
    }
    return isValid;
  }),
});
