// pages/userProfile/userProfile.ts
import { createStoreBindings } from "mobx-miniprogram-bindings";
import { userStore } from "../../store/user";
import { AuthApi } from "../../services/api/auth";
import type { ApiResponse } from "../../types/api";
import type { LoginResponse } from "../../services/api/auth";

Page({
  data: {
    defaultAvatar:
      "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0",
  },

  onLoad() {
    (this as any).storeBindings = createStoreBindings(this, {
      store: userStore,
      fields: {
        user: "user",
        isLoggedIn: "isLoggedIn",
        accessToken: "accessToken",
        refreshToken: "refreshToken",
      },
      actions: {
        setUser: "setUser",
        clearUser: "clearUser",
        setAuth: "setAuth",
      },
    });
  },

  onUnload() {
    (this as any).storeBindings.destroyStoreBindings();
  },

  onGetPhoneNumber(e: any) {
    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      wx.showToast({ title: "需要手机号授权", icon: "none" });
      return;
    }

    wx.showLoading({ title: "登录中..." });
    wx.login({
      success: (loginRes) => {
        if (!loginRes.code) {
          wx.hideLoading();
          wx.showToast({ title: "登录凭证获取失败", icon: "none" });
          return;
        }
        this.loginWithCode(loginRes.code);
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: "登录失败", icon: "none" });
      },
    });
  },

  async loginWithCode(code: string) {
    try {
      const res: ApiResponse<LoginResponse> = await AuthApi.wechatLogin({
        code,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || "登录失败");
      }

      const d = res.data;
      const that = this as any;
      that.setUser(d.user);
      that.setAuth({
        accessToken: d.accessToken,
        refreshToken: d.refreshToken,
      });

      wx.hideLoading();
      wx.showToast({ title: "登录成功", icon: "success" });
    } catch (err: any) {
      try {
        wx.hideLoading();
      } catch {}
      wx.showToast({ title: err?.message || "登录失败", icon: "none" });
    }
  },

  onLogout() {
    (this as any).clearUser();
    wx.showToast({ title: "已退出", icon: "none" });
  },
});
