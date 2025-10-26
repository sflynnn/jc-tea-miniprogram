/**
 * Store使用示例
 * 这个文件展示了如何在不同场景下使用Store
 */

import { userStore, uiStore, appStore } from "./index";
import { StoreUtils } from "./utils";

// ===== 页面使用示例 =====

// 示例1: 登录页面
export const LoginPageExample = {
  onLoad() {
    // 绑定Store
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: ["isLoggedIn"],
      ui: ["loading", "networkStatus"],
      actions: {
        user: ["setUser", "setAuth"],
        ui: ["showToast", "showLoading", "hideLoading"],
      },
    });
  },

  onUnload() {
    (this as any).storeBindings.storeBindings.destroy();
  },

  async handleLogin() {
    const that = this as any;
    
    // 检查网络状态
    if (!that.networkStatus.isConnected) {
      that.showToast("网络连接已断开", "error");
      return;
    }

    that.showLoading("登录中...");
    
    try {
      // 模拟登录API调用
      const loginData = await this.mockLoginApi();
      
      // 类型断言以消除loginData类型推断错误
      const { user, accessToken, refreshToken } = loginData as {
        user: any;
        accessToken: string;
        refreshToken: string;
      };

      // 设置用户信息和token
      that.setUser(user);
      that.setAuth({
        accessToken,
        refreshToken,
      });

      
      that.hideLoading();
      that.showToast("登录成功", "success");
      
      // 跳转到主页
      wx.switchTab({ url: "/pages/index/index" });
      
    } catch (error: any) {
      that.hideLoading();
      that.showToast(error.message || "登录失败", "error");
    }
  },

  async mockLoginApi() {
    // 模拟API调用
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          user: {
            userId: 1,
            nickname: "测试用户",
            currentLevel: "黄金会员",
            levelOrder: 2,
            currentPoints: 1500,
            totalPoints: 2000,
            usedPoints: 500,
            totalCheckinDays: 30,
            continuousCheckinDays: 5,
            lastCheckinDate: "2024-01-15",
            discountRate: 0.9,
            isNewUser: 0,
            lastLoginTime: new Date().toISOString(),
            status: "active",
          },
          accessToken: "mock_access_token",
          refreshToken: "mock_refresh_token",
        });
      }, 1000);
    });
  },
};

// 示例2: 用户设置页面
export const SettingsPageExample = {
  onLoad() {
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: ["user", "isLoggedIn"],
      app: ["config", "systemInfo"],
      ui: ["loading"],
      actions: {
        user: ["updateUser", "clearUser"],
        app: ["setTheme", "setLanguage"],
        ui: ["showToast", "showModal"],
      },
    });
  },

  onUnload() {
    (this as any).storeBindings.storeBindings.destroy();
  },

  // 切换主题
  handleThemeChange() {
    const that = this as any;
    const newTheme = that.config.theme === "light" ? "dark" : "light";
    
    that.setTheme(newTheme);
    that.showToast(`已切换到${newTheme === "light" ? "浅色" : "深色"}主题`, "success");
  },

  // 更新昵称
  handleNicknameUpdate(newNickname: string) {
    const that = this as any;
    
    if (!newNickname.trim()) {
      that.showToast("昵称不能为空", "warning");
      return;
    }

    that.updateUser({ nickname: newNickname });
    that.showToast("昵称更新成功", "success");
  },

  // 退出登录
  handleLogout() {
    const that = this as any;
    
    that.showModal({
      title: "确认退出",
      content: "确定要退出登录吗？",
      onConfirm: () => {
        that.clearUser();
        that.showToast("已退出登录", "info");
        wx.reLaunch({ url: "/pages/index/index" });
      },
    });
  },
};

// ===== 组件使用示例 =====

// 示例3: 用户头像组件
export const UserAvatarComponentExample = {
  ...StoreUtils.createComponentStoreBindings({
    user: ["user", "isLoggedIn"],
    ui: ["loading"],
    actions: {
      ui: ["showToast"],
    },
  }),

  methods: {
    // 点击头像
    handleAvatarTap() {
      const that = this as any;
      
      if (!that.isLoggedIn) {
        that.showToast("请先登录", "warning");
        wx.navigateTo({ url: "/pages/login/login" });
        return;
      }

      // 显示用户菜单
      wx.showActionSheet({
        itemList: ["查看个人资料", "设置"],
        success: (res) => {
          if (res.tapIndex === 0) {
            wx.navigateTo({ url: "/pages/profile/profile" });
          } else if (res.tapIndex === 1) {
            wx.navigateTo({ url: "/pages/settings/settings" });
          }
        },
      });
    },
  },
};

// ===== 直接使用Store示例 =====

// 示例4: 工具函数中使用Store
export class StoreUsageExamples {
  
  // 检查用户权限
  static checkUserPermission(): boolean {
    if (!userStore.isLoggedIn) {
      uiStore.showToast("请先登录", "warning");
      return false;
    }

    if (!userStore.checkAuthStatus()) {
      uiStore.showToast("登录已过期，请重新登录", "error");
      return false;
    }

    return true;
  }

  // 显示网络错误
  static handleNetworkError(error: any) {
    console.error("Network Error:", error);
    
    if (!uiStore.networkStatus.isConnected) {
      uiStore.showToast("网络连接已断开", "error");
    } else {
      uiStore.showToast("网络请求失败，请重试", "error");
    }
  }

  // 更新用户积分
  static updateUserPoints(newPoints: number) {
    if (!userStore.user) return;

    const oldPoints = userStore.user.currentPoints;
    userStore.updateUser({ currentPoints: newPoints });

    const diff = newPoints - oldPoints;
    if (diff > 0) {
      uiStore.showToast(`获得 ${diff} 积分！`, "success");
    } else if (diff < 0) {
      uiStore.showToast(`消耗 ${Math.abs(diff)} 积分`, "info");
    }
  }

  // 处理应用错误
  static handleAppError(error: any, context?: string) {
    console.error(`App Error ${context ? `in ${context}` : ""}:`, error);
    
    if (appStore.config.enableDebug) {
      // 开发模式显示详细错误
      uiStore.showModal({
        title: "调试信息",
        content: `错误: ${error.message}\n位置: ${context || "未知"}`,
      });
    } else {
      // 生产模式显示友好提示
      uiStore.showToast("操作失败，请重试", "error");
    }
  }

  // 检查应用更新
  static async checkAppUpdate() {
    try {
      const updateManager = wx.getUpdateManager();
      
      updateManager.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          uiStore.showModal({
            title: "发现新版本",
            content: "发现新版本，是否立即更新？",
            onConfirm: () => {
              uiStore.showLoading("更新中...");
            },
          });
        }
      });

      updateManager.onUpdateReady(() => {
        uiStore.hideLoading();
        uiStore.showModal({
          title: "更新完成",
          content: "新版本已准备好，是否立即重启应用？",
          onConfirm: () => {
            updateManager.applyUpdate();
          },
        });
      });

      updateManager.onUpdateFailed(() => {
        uiStore.hideLoading();
        uiStore.showToast("更新失败，请稍后重试", "error");
      });
      
    } catch (error) {
      console.error("Check update failed:", error);
    }
  }
}

// ===== 高级使用示例 =====

// 示例5: Store数据同步
export class StoreDataSync {
  
  // 同步用户数据到服务器
  static async syncUserDataToServer() {
    if (!userStore.isLoggedIn || !userStore.user) {
      return;
    }

    try {
      uiStore.showLoading("同步中...");
      
      // 模拟API调用
      await this.mockSyncApi(userStore.user);
      
      uiStore.hideLoading();
      uiStore.showToast("数据同步成功", "success");
      
    } catch (error: any) {
      uiStore.hideLoading();
      uiStore.showToast("数据同步失败", "error");
      console.error("Sync failed:", error);
    }
  }

  // 从服务器获取最新用户数据
  static async fetchLatestUserData() {
    if (!userStore.checkAuthStatus()) {
      return;
    }

    try {
      const userData = await this.mockFetchApi();
      if (userData && typeof userData === "object") {
        userStore.updateUser(userData as Partial<NonNullable<typeof userStore["user"]>>);
      }
    } catch (error) {
      console.error("Fetch user data failed:", error);
    }
  }

  private static async mockSyncApi(userData: any) {
    return new Promise((resolve) => {
      setTimeout(resolve, 1000);
    });
  }

  private static async mockFetchApi() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          currentPoints: 1600,
          totalCheckinDays: 31,
          continuousCheckinDays: 6,
        });
      }, 500);
    });
  }
}

// 示例6: Store监听器
export class StoreListeners {
  
  // 监听用户登录状态变化
  static setupUserLoginListener() {
    // 注意：这只是示例，实际使用时需要根据mobx的observe API
    
    // 模拟监听逻辑
    setInterval(() => {
      if (userStore.isLoggedIn && !userStore.checkAuthStatus()) {
        uiStore.showToast("登录状态已过期", "warning");
      }
    }, 60000); // 每分钟检查一次
  }

  // 监听网络状态变化
  static setupNetworkListener() {
    wx.onNetworkStatusChange((res) => {
      uiStore.updateNetworkStatus(res.isConnected, res.networkType);
      
      if (!res.isConnected) {
        uiStore.showToast("网络连接已断开", "warning");
      } else {
        uiStore.showToast("网络连接已恢复", "success");
      }
    });
  }
}

// 导出所有示例
export const StoreExamples = {
  LoginPageExample,
  SettingsPageExample,
  UserAvatarComponentExample,
  StoreUsageExamples,
  StoreDataSync,
  StoreListeners,
};
