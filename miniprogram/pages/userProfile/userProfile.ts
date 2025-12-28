// pages/userProfile/userProfile.ts
import { uiStore, createStoreBindings } from "../../store/index";
import { appStore } from "../../store/app";
import { userStore } from "../../store/user";
import { couponsStore } from "../../store/coupons";
import { inviteStore } from "../../store/invite";
import { AuthApi } from "../../services/api/auth";
import { levelsApi } from "../../services/api/levels";
import { announcementsApi } from "../../services/api/announcements";
import type { ApiResponse } from "../../types/api";
import type { LoginResponse, UserProfileResponse } from "../../services/api/auth";
import { formatMoney } from "../../utils/formatters";
import { updateTabBarSelected } from "../../utils/tabbar";

// 存储登录后待执行的回调（不能放在 data 中，setData 不支持函数）
let pendingActionAfterLogin: (() => void) | null = null;

Page({
  data: {
    defaultAvatar:
      "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0",
    isExpanded: false, // 控制浅色区域展开/收起状态
    blueSectionHeight: 0, // 蓝色区域的实际高度
    translateY: 0, // 浅色区域的动态位移值
    bottomSectionHeight: 0, // 浅色区域的动态高度
    memberDiscountText: "八", // 会员折扣文本
    showLoginModal: false, // 控制登录引导弹窗显示
    progressPercent: 0, // 经验条百分比（0-100）
    levelCurrentPoints: 0,
    levelTotalPoints: 0,
    formattedBalance: "¥0.00", // 格式化的账户余额
    inviteCode: "", // 邀请码
    availableCouponsCount: 0, // 可用优惠券数量
    unreadAnnouncementCount: 0, // 未读公告数量
  },

  onLoad() {
    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 绑定 invite store
    (this as any).inviteStoreBindings = createStoreBindings(this, {
      store: inviteStore,
      fields: ["inviteCode"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/pages/userProfile/userProfile");

    // 确保进入页面时默认收起状态
    this.setData({
      isExpanded: false,
    });

    // 初始化页面数据
    this.initPageData();

    // 检查登录状态并调整页面高度
    this.checkLoginStatusAndAdjustLayout();

    // 初次进入“我的”页强制拉取优惠券数量，避免使用旧缓存
    if (userStore.isLoggedIn && userStore.accessToken) {
      couponsStore
        .fetchMyCoupons(undefined, { skipCache: true, skipDuplicateCheck: true })
        .then(() => this.updateCouponsCount())
        .catch(() => {
          // 静默处理错误
        });
    }
  },

  onReady() {
    // 确保页面渲染完成后默认收起状态
    this.setData({
      isExpanded: false,
    });

    // 页面渲染完成后计算蓝色区域高度
    this.measureBlueSectionHeight();
  },

  onShow() {
    // 页面显示时同步TabBar状态
    updateTabBarSelected(this, "/pages/userProfile/userProfile");

    // 确保每次进入页面时会员卡都处于收起状态
    this.setData({
      isExpanded: false,
    });

    // 加载公告未读数量（无需登录）
    this.loadAnnouncementCount();

    // 如果用户已登录，调用profile接口获取最新用户信息
    if (userStore.isLoggedIn && userStore.accessToken) {
      this.fetchUserProfile();
      this.fetchLevelProgress();
      // 获取邀请数据（如果缓存过期或未加载）
      if (!inviteStore.inviteCode) {
        inviteStore.fetchStatistics().catch(() => {
          // 静默处理错误
        });
      }
      // 获取优惠券数据（如果缓存过期）
      if (couponsStore.isCacheExpired()) {
        couponsStore
          .fetchMyCoupons()
          .then(() => {
            this.updateCouponsCount();
          })
          .catch(() => {
            // 静默处理错误
          });
      } else {
        this.updateCouponsCount();
      }
    } else {
      // 未登录时只更新页面数据
      this.updatePageData();
    }

    // 检查是否需要刷新页面数据
    if (appStore.getPageRefreshFlag("userProfile")) {
      // 清除刷新标记
      appStore.clearPageRefreshFlag("userProfile");

      // 异步刷新页面数据（刷新完成后会自动更新进度条和折扣文本）
      this.refreshUserData();
    }
  },

  onUnload() {
    // 清理 store 绑定
    if ((this as any).uiStoreBindings) {
      (this as any).uiStoreBindings.destroyStoreBindings();
    }
    if ((this as any).inviteStoreBindings) {
      (this as any).inviteStoreBindings.destroyStoreBindings();
    }
  },

  // 初始化页面数据
  initPageData() {
    this.updatePageData();
  },

  // 更新页面数据（直接从store获取）
  updatePageData() {
    // 直接从store获取数据并设置到页面，确保 user 始终为对象
    this.setData({
      user: userStore.user || {}, // 确保不为 null
      isLoggedIn: userStore.isLoggedIn,
      loading: uiStore.loading,
    });

    // 更新计算数据
    this.updateProgressPercent();
    this.updateMemberDiscountText();
    this.updateBalanceDisplay();
    this.updateCouponsCount();

    // 检查登录状态并调整布局
    this.checkLoginStatusAndAdjustLayout();
  },

  async onGetPhoneNumber(e: any) {
    // 处理来自登录引导组件的事件数据
    const detail = e.detail || e;

    if (!detail) {
      uiStore.showToast("授权数据获取失败", "error");
      return;
    }

    if (detail.errMsg !== "getPhoneNumber:ok") {
      uiStore.showToast("需要手机号授权", "warning");
      return;
    }

    // 使用更可靠的网络状态检查
    const isConnected = await this.checkNetworkStatus();
    if (!isConnected) {
      uiStore.showToast("网络连接已断开，请检查网络", "error");
      return;
    }

    // 网络正常，继续登录流程
    this.proceedWithLogin(detail);
  },

  proceedWithLogin(phoneAuthDetail?: any) {
    uiStore.showLoading("登录中...");

    // 正常登录流程
    wx.login({
      success: (loginRes) => {
        if (!loginRes.code) {
          uiStore.hideLoading();
          uiStore.showToast("登录凭证获取失败", "error");
          return;
        }
        this.loginWithCode(loginRes.code, phoneAuthDetail);
      },
      fail: () => {
        uiStore.hideLoading();
        uiStore.showToast("登录失败", "error");
      },
    });
  },

  async loginWithCode(code: string, phoneAuthDetail?: any) {
    try {
      const res: ApiResponse<LoginResponse> = await AuthApi.wechatLogin({
        code,
        encryptedData: phoneAuthDetail?.encryptedData,
        iv: phoneAuthDetail?.iv,
        userInfo: phoneAuthDetail?.userInfo
          ? {
              nickName: phoneAuthDetail.userInfo.nickName,
              avatarUrl: phoneAuthDetail.userInfo.avatarUrl,
              gender: phoneAuthDetail.userInfo.gender,
            }
          : undefined,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || "登录失败");
      }

      const d = res.data;

      // 先设置token，因为profile接口需要认证
      userStore.setAuth({
        accessToken: d.accessToken,
        refreshToken: d.refreshToken,
      });

      // 打印服务器返回的手机号（若有）

      // 获取详细的用户信息
      await this.fetchUserProfile();
      await this.fetchLevelProgress();

      uiStore.hideLoading();
      uiStore.showToast("登录成功", "success");

      // 登录成功后重新调整页面布局
      this.checkLoginStatusAndAdjustLayout();

      // 更新页面数据以反映登录状态变化
      this.updatePageData();

      // 更新折扣文本和余额显示（进度条更新在getUserProfileAfterLogin中处理，避免重复调用）
      this.updateMemberDiscountText();
      this.updateBalanceDisplay();

      // 登录成功后获取优惠券数量
      couponsStore.fetchSummary({ skipCache: true }).catch(() => {
        // 静默处理错误
      });

      // 执行登录前保存的操作
      if (pendingActionAfterLogin && typeof pendingActionAfterLogin === "function") {
        const action = pendingActionAfterLogin;
        // 清空保存的操作
        pendingActionAfterLogin = null;
        // 延迟执行，确保登录成功提示显示后再执行
        setTimeout(() => {
          try {
            action();
          } catch (error) {
            console.error("执行登录后操作失败:", error);
          }
        }, 500);
      } else if (pendingActionAfterLogin && typeof pendingActionAfterLogin !== "function") {
        // 如果 pendingActionAfterLogin 不是函数，清除它并记录警告
        console.warn("pendingActionAfterLogin 不是函数，已清除:", pendingActionAfterLogin);
        pendingActionAfterLogin = null;
      }
    } catch (err: any) {
      uiStore.hideLoading();
      uiStore.showToast(err?.message || "登录失败", "error");
    }
  },

  onLogout() {
    const that = this as any;
    // 显示确认对话框
    uiStore.showModal({
      title: "确认退出",
      content: "确定要退出登录吗？",
      // @ts-expect-error: 兼容 uiStore.showModal 扩展 onConfirm 钩子，见自定义 UI 组件实现
      onConfirm: async () => {
        try {
          // 尝试从 userStore 直接获取
          const { userStore } = require("../../store/index");

          const refresh = that.refreshToken || userStore.refreshToken;
          if (refresh) {
            await AuthApi.logout(refresh);
          }
        } catch (err) {
          // 即使失败也清理本地登录状态，避免残留
        } finally {
          userStore.clearUser();
          uiStore.showToast("已退出登录", "info");

          // 延迟重新加载页面，确保toast显示完成
          setTimeout(() => {
            // 重新加载当前页面
            wx.reLaunch({
              url: "/pages/userProfile/userProfile",
            });
          }, 1500);
        }
      },
    });
  },

  // 网络状态检查辅助方法
  checkNetworkStatus(): Promise<boolean> {
    return new Promise((resolve) => {
      wx.getNetworkType({
        success: (res) => {
          const isConnected = res.networkType !== "none";
          resolve(isConnected);
        },
        fail: () => {
          // 检查失败时，假设网络正常，避免阻塞用户
          resolve(true);
        },
      });
    });
  },

  // 测量蓝色区域的实际高度
  measureBlueSectionHeight() {
    // 临时显示权益内容来测量完整高度（如果有的话）
    this.setData({
      isExpanded: true,
    });

    // 等待DOM更新后再测量
    wx.nextTick(() => {
      const query = wx.createSelectorQuery();
      query.select(".blue-section").boundingClientRect((rect) => {
        if (rect) {
          const blueSectionHeight = rect.height;
          this.setData({
            blueSectionHeight: blueSectionHeight,
            isExpanded: false, // 测量完成后强制收起
          });
        }
      });
      query.exec();
    });
  },

  // 处理会员卡组件的点击事件
  onMemberCardTap(event: any) {
    const { isExpanded } = event.detail;

    this.setData({
      isExpanded: isExpanded,
    });
  },

  // 处理展开/收起提示图标的点击事件
  onExpandHintTap() {
    // 点击提示图标时切换卡片展开/收起状态
    this.setData({
      isExpanded: !this.data.isExpanded,
    });
  },

  // 导航到个人信息页面
  navigateToPersonalInfo() {
    // 直接从userStore获取登录状态，避免Store绑定问题
    const isLoggedIn = userStore.isLoggedIn;

    // 使用直接从Store获取的登录状态
    if (!isLoggedIn) {
      this.showLoginGuide();
      return;
    }

    wx.navigateTo({
      url: "/subpackages/user/pages/editProfile/editProfile",
    });
  },

  // 导航到我的地址页面
  navigateToAddress() {
    // 直接从userStore获取登录状态
    const isLoggedIn = userStore.isLoggedIn;

    if (!isLoggedIn) {
      this.showLoginGuide();
      return;
    }
    wx.navigateTo({
      url: "/subpackages/address/pages/address-list/address-list",
    });
  },

  // 导航到协议说明页面
  navigateToPrivacy() {
    wx.navigateTo({
      url: "/subpackages/policy/pages/policy-list/policy-list",
    });
  },

  // 导航到系统设置页面
  navigateToSettings() {
    wx.navigateTo({
      url: "/pages/settings/settings",
    });
  },

  // 检查登录状态并调整布局
  checkLoginStatusAndAdjustLayout() {
    // 当登录状态发生变化时，需要重新计算页面高度
    // 这个方法会在登录/登出后被调用
    wx.nextTick(() => {
      this.measureBlueSectionHeight();
      // 移除这里的 updateProgressPercent 调用，避免在用户数据未准备好时调用
    });
  },

  // 检查功能权限
  checkLoginRequired(action: string = "") {
    // 直接从userStore获取登录状态
    const isLoggedIn = userStore.isLoggedIn;
    if (!isLoggedIn) {
      uiStore.showToast(`请先登录${action ? "后再" + action : ""}`, "warning");
      return false;
    }
    return true;
  },

  // 处理需要登录的功能调用
  handleLoginRequired(callback: () => void, actionName?: string) {
    if (this.checkLoginRequired(actionName)) {
      callback();
    }
  },

  // 更新会员折扣文本
  updateMemberDiscountText() {
    const user = userStore.user;
    let discountText = "八"; // 默认值

    if (user && user.currentLevel && user.currentLevel.discountRate) {
      // 将折扣率转换为文本，例如 0.8 -> "八"
      const discountNumber = Math.round(user.currentLevel.discountRate * 10);
      const numberMap: { [key: number]: string } = {
        10: "十",
        9: "九",
        8: "八",
        7: "七",
        6: "六",
        5: "五",
        4: "四",
        3: "三",
        2: "二",
        1: "一",
      };
      discountText = numberMap[discountNumber] || discountNumber.toString();
    }

    this.setData({
      memberDiscountText: discountText,
    });
  },

  // 获取格式化的余额
  getFormattedBalance() {
    const user = userStore.user;
    if (user && user.accountBalance !== undefined && user.accountBalance !== null) {
      return formatMoney(user.accountBalance);
    }
    return "¥0.00";
  },

  // 更新余额显示
  updateBalanceDisplay() {
    const formattedBalance = this.getFormattedBalance();
    this.setData({
      formattedBalance: formattedBalance,
    });
  },

  // 更新优惠券数量显示
  updateCouponsCount() {
    const isLoggedIn = userStore.isLoggedIn;
    let availableCouponsCount = 0;

    if (isLoggedIn) {
      // 优先使用后端返回的汇总数量，避免前端状态过滤导致与接口不一致
      const summary = couponsStore.summary;
      if (summary && typeof summary.totalCount === "number") {
        availableCouponsCount = summary.totalCount;
      } else if (summary && typeof summary.availableCount === "number") {
        availableCouponsCount = summary.availableCount;
      } else {
        // 兜底使用本地已加载的优惠券列表数量
        availableCouponsCount = couponsStore.myCoupons?.length || 0;
      }
    }

    this.setData({
      availableCouponsCount: availableCouponsCount,
    });
  },

  // 更新经验条进度
  updateProgressPercent(levelProgressOverride?: any) {
    const levelProgress = levelProgressOverride || (this.data as any).levelProgress;
    if (!levelProgress || !levelProgress.progress) {
      return;
    }

    const progress = levelProgress.progress;
    const isMaxLevel = Number(progress.isMaxLevel) === 1;
    const currentPoints = Number(progress.currentPoints ?? 0);
    const requiredPoints = Number(progress.requiredPoints ?? 0);
    const totalPoints = isMaxLevel ? currentPoints : requiredPoints;

    const rawPercent = Number(progress.progressPercent ?? 0);
    const percent = rawPercent > 0 && rawPercent < 1 ? 1 : Math.max(0, Math.min(100, rawPercent));

    this.setData({
      progressPercent: Number(percent.toFixed(2)),
      levelCurrentPoints: currentPoints,
      levelTotalPoints: totalPoints,
    });
  },

  async fetchLevelProgress() {
    try {
      const res = await levelsApi.getLevelProgress();
      if (!res.success || !res.data) {
        return;
      }

      this.setData({
        levelProgress: res.data,
      });
      this.updateProgressPercent(res.data);
    } catch {
      // 静默处理错误
    }
  },

  // 显示登录引导弹窗
  // @param pendingAction 登录成功后需要执行的回调函数
  showLoginGuide(pendingAction?: () => void) {
    // 保存待执行的操作到模块级变量（setData 不支持函数）
    if (pendingAction) {
      pendingActionAfterLogin = pendingAction;
    }

    // 隐藏自定义 TabBar，避免弹窗被挡住
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: true });
      }
    } catch {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: true,
    });
  },

  // 隐藏登录引导弹窗
  hideLoginGuide() {
    // 恢复显示自定义 TabBar
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: false });
      }
    } catch {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: false,
    });
  },

  // 处理登录引导弹窗的登录事件
  handleLogin(e: any) {
    // 隐藏弹窗
    this.hideLoginGuide();

    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      uiStore.showToast("登录数据获取失败", "error");
      return;
    }

    // 构造正确的事件对象格式给 onGetPhoneNumber 方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData,
    };

    // 使用原有的登录逻辑
    this.onGetPhoneNumber(phoneAuthEvent);
  },

  // 获取用户详细信息
  async fetchUserProfile() {
    try {
      const profileRes: ApiResponse<UserProfileResponse> = await AuthApi.getUserProfile();

      if (!profileRes.success || !profileRes.data) {
        throw new Error(profileRes.message || "获取用户信息失败");
      }

      // 设置用户数据
      userStore.setUser(profileRes.data);

      // 更新页面数据
      this.updatePageData();
    } catch (err: any) {
      // 获取失败时仍然更新页面数据（使用缓存数据）
      this.updatePageData();

      // 这里不显示错误toast，因为登录已经成功了，只是获取详细信息失败
      // 可以使用登录接口返回的基础用户信息
    }
  },

  // 刷新用户数据
  async refreshUserData() {
    try {
      const that = this as any;

      // 检查Store绑定状态
      const hasStoreBinding = that.storeBindings && that.storeBindings.storeBindings;

      // 多重登录状态检查
      let isLoggedIn = false;
      if (hasStoreBinding) {
        isLoggedIn = that.isLoggedIn;
      } else {
        // Store未绑定时，直接从userStore检查
        isLoggedIn = userStore.isLoggedIn;
      }

      // 如果都显示未登录，还检查本地存储
      if (!isLoggedIn) {
        const accessToken = wx.getStorageSync("accessToken");
        const userData = wx.getStorageSync("user_data");
        const hasLocalAuth = !!(accessToken && userData);
        if (hasLocalAuth) {
          isLoggedIn = true;
        }
      }

      // 最终登录状态检查
      if (!isLoggedIn) {
        return;
      }

      // 检查用户数据（支持多重来源）
      let currentUser = null;
      if (hasStoreBinding && that.user) {
        currentUser = that.user;
      } else if (!hasStoreBinding && userStore.user) {
        currentUser = userStore.user;
      }

      if (!currentUser || !currentUser.id) {
        // 尝试直接从userStore获取
        if (userStore.user && userStore.user.id) {
          this.fetchLevelProgress();
          this.updateMemberDiscountText();
          this.updateBalanceDisplay();
          return;
        }

        // 尝试从本地存储获取
        const localUserData = wx.getStorageSync("user_data");
        if (localUserData && localUserData.id) {
          this.fetchLevelProgress();
          this.updateMemberDiscountText();
          this.updateBalanceDisplay();
          return;
        }

        return;
      }

      // 重新获取用户资料
      const profileRes = await AuthApi.getUserProfile();

      if (profileRes && profileRes.success && profileRes.data) {
        // 更新用户数据
        userStore.setUser(profileRes.data);

        // 重新计算进度条、折扣文本和余额显示
        this.fetchLevelProgress();
        this.updateMemberDiscountText();
        this.updateBalanceDisplay();

        // 显示刷新成功提示
        uiStore.showToast("个人信息已更新", "success");
      } else {
        // 使用现有数据更新界面
        if (currentUser) {
          this.fetchLevelProgress();
          this.updateMemberDiscountText();
          this.updateBalanceDisplay();
          uiStore.showToast("获取最新信息失败，显示缓存数据", "warning");
        } else {
          uiStore.showToast("获取用户信息失败", "error");
        }
      }
    } catch (error: any) {
      const that = this as any;

      // 出错时尝试使用现有数据（重新检查所有数据源）
      let fallbackUser = null;
      if (that.user && that.user.id) {
        fallbackUser = that.user;
      } else if (userStore.user && userStore.user.id) {
        fallbackUser = userStore.user;
      } else {
        const localUserData = wx.getStorageSync("user_data");
        if (localUserData && localUserData.id) {
          fallbackUser = localUserData;
        }
      }

      if (fallbackUser) {
        this.fetchLevelProgress();
        this.updateMemberDiscountText();
        this.updateBalanceDisplay();
        uiStore.showToast("网络错误，显示缓存数据", "warning");
      } else {
        uiStore.showToast("数据更新失败", "error");
      }
    }
  },

  // 跳转到编辑个人资料页面
  onEditProfile() {
    const isLoggedIn = userStore.isLoggedIn;

    if (!isLoggedIn) {
      this.showLoginGuide(() => {
        wx.navigateTo({
          url: "/subpackages/user/pages/editProfile/editProfile",
        });
      });
      return;
    }

    wx.navigateTo({
      url: "/subpackages/user/pages/editProfile/editProfile",
    });
  },

  // 跳转到充值页面
  navigateToRecharge() {
    const isLoggedIn = userStore.isLoggedIn;

    if (!isLoggedIn) {
      this.showLoginGuide(() => {
        wx.navigateTo({
          url: "/subpackages/user/pages/recharge/recharge",
        });
      });
      return;
    }

    wx.navigateTo({
      url: "/subpackages/user/pages/recharge/recharge",
    });
  },

  // 跳转到我的优惠券页面
  navigateToMyCoupons() {
    const isLoggedIn = userStore.isLoggedIn;

    if (!isLoggedIn) {
      this.showLoginGuide(() => {
        wx.navigateTo({
          url: "/subpackages/coupon/pages/my-coupons/my-coupons",
        });
      });
      return;
    }

    wx.navigateTo({
      url: "/subpackages/coupon/pages/my-coupons/my-coupons",
    });
  },

  /**
   * 我的订单 - 跳转全部订单
   */
  onOrderAllTap() {
    const isLoggedIn = userStore.isLoggedIn;

    const navigate = () => {
      wx.navigateTo({
        url: "/subpackages/order/pages/order-list/order-list",
      });
    };

    if (!isLoggedIn) {
      // 未登录时先唤起登录，引导成功后再跳转
      this.showLoginGuide(navigate);
      return;
    }

    navigate();
  },

  /**
   * 我的订单 - 跳转指定状态的订单列表
   */
  onOrderStatusTap(e: any) {
    const { status } = e.currentTarget.dataset || {};
    const isLoggedIn = userStore.isLoggedIn;

    const navigate = () => {
      const query = status ? `?status=${status}` : "";
      wx.navigateTo({
        url: `/subpackages/order/pages/order-list/order-list${query}`,
      });
    };

    if (!isLoggedIn) {
      // 未登录时先唤起登录，引导成功后再跳转
      this.showLoginGuide(navigate);
      return;
    }

    navigate();
  },

  // 跳转到优惠券中心
  navigateToCouponCenter() {
    wx.navigateTo({
      url: "/subpackages/coupon/pages/coupon-center/coupon-center",
    });
  },

  // 跳转到通知公告
  navigateToAnnouncements() {
    wx.navigateTo({
      url: "/subpackages/user/pages/announcements/announcements",
    });
  },

  // 加载公告未读数量
  async loadAnnouncementCount() {
    try {
      const res = await announcementsApi.getUnreadStatus();
      if (res.success && res.data) {
        this.setData({
          unreadAnnouncementCount: res.data.unreadCount || 0,
        });
      }
    } catch (error) {
      // 静默失败
    }
  },

  // 防止弹窗背景滚动
  preventMove() {
    // 空函数，阻止事件传播
  },

  // 弹窗内容点击事件（防止冒泡关闭弹窗）
  onModalTap() {
    // 空函数，阻止事件冒泡
  },

  // 会员卡swiper更新事件处理（新增）
  onSwiperUpdate() {
    // 处理swiper更新事件
  },

  // 调试：检查会员卡状态
  checkMemberCardStatus() {
    // 获取会员卡组件实例
    const memberCardComponent =
      this.selectComponent("#member-card") || this.selectComponent("member-card");
    if (memberCardComponent) {
      memberCardComponent.getSwiperState();
    }
  },

  // 手动设置会员等级（调试用）
  debugSetLevel(level: string) {
    // 更新本地数据
    const currentUser = userStore.user;
    if (currentUser) {
      const userData = { ...currentUser };
      if (!userData.currentLevel) {
        userData.currentLevel = { name: level, code: level.toLowerCase(), discountRate: 0.95 };
      } else {
        userData.currentLevel.name = level;
      }

      userStore.setUser(userData);
      this.updatePageData();

      // 延迟检查状态
      setTimeout(() => {
        this.checkMemberCardStatus();
      }, 200);
    }
  },

  // 签到有礼点击事件
  onSignInTap() {
    // catchtap 已经阻止了事件冒泡，不需要额外处理
    const isLoggedIn = userStore.isLoggedIn;
    if (!isLoggedIn) {
      this.showLoginGuide();
      return;
    }

    // 跳转到积分签到页面
    wx.navigateTo({
      url: "/subpackages/user/pages/points-checkin/points-checkin",
    });
  },

  // 跳转到积分签到页面
  navigateToPointsCheckin() {
    const isLoggedIn = userStore.isLoggedIn;
    if (!isLoggedIn) {
      this.showLoginGuide();
      return;
    }

    wx.navigateTo({
      url: "/subpackages/user/pages/points-checkin/points-checkin",
    });
  },
  // 邀请入口 - 生成海报或打开邀请页
  onInvitePoster() {
    const navigate = () => {
      wx.navigateTo({
        url: "/subpackages/user/pages/invite/invite",
      });
    };
    if (!userStore.isLoggedIn) {
      this.showLoginGuide(navigate);
      return;
    }
    navigate();
  },
  // 邀请入口 - 分享/详情
  onInviteShare() {
    const navigate = () => {
      wx.navigateTo({
        url: "/subpackages/user/pages/invite/invite",
      });
    };
    if (!userStore.isLoggedIn) {
      this.showLoginGuide(navigate);
      return;
    }
    navigate();
  },

  // 点击邀请按钮
  onInviteTap() {
    const navigate = () => {
      wx.navigateTo({
        url: "/subpackages/user/pages/invite/invite",
      });
    };
    if (!userStore.isLoggedIn) {
      this.showLoginGuide(navigate);
      return;
    }
    navigate();
  },

  // 复制邀请码
  onCopyInviteCode() {
    const code = this.data.inviteCode;
    if (code) {
      wx.setClipboardData({
        data: code,
        success: () => {
          uiStore.showToast("邀请码已复制", "success");
        },
        fail: () => {
          uiStore.showToast("复制失败", "error");
        },
      });
    }
  },
});
