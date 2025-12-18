/**
 * 商品列表页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { productsStore, userStore, uiStore } from "../../store/index";
import { couponsStore } from "../../store/coupons";
import { AuthApi } from "../../services/api/auth";
import type { Product, TeaType } from "../../services/api/products";
import { updateTabBarSelected } from "../../utils/tabbar";

Page({
  behaviors: [storeBindingsBehavior],

  /**
   * 页面的初始数据
   */
  data: {
    // 筛选条件
    filters: {
      teaType: "" as TeaType | "",
      brandId: null as number | null,
      originId: null as number | null,
      priceMin: null as number | null,
      priceMax: null as number | null,
    },

    // 排序方式
    ordering: "-sortOrder",

    // 排序选项（后端支持：createdAt, sortOrder, viewCount, minPrice）
    orderingOptions: [
      { label: "推荐", value: "-sortOrder" },
      { label: "最新", value: "-createdAt" },
      { label: "热门", value: "-viewCount" },
      { label: "价格升序", value: "minPrice" },
      { label: "价格降序", value: "-minPrice" },
    ],

    // 当前选中的排序索引
    activeOrderingIndex: 0,

    // 下拉刷新状态
    refreshing: false,

    // 是否正在加载更多
    loadingMore: false,

    // 是否还有更多数据
    hasMore: true,

    // 是否显示筛选弹窗
    showFilterPopup: false,

    // Toast 配置
    toastConfig: {
      visible: false,
      message: "",
      type: "success" as "success" | "error" | "warning" | "info",
    },

    // 登录引导弹窗
    showLoginModal: false,

    // 登录成功后需要执行的回调函数
    pendingActionAfterLogin: null as (() => void) | null,

    // 回到顶部按钮显示状态
    showBackToTop: false,

    // 滚动位置（用于控制scroll-view回到顶部）
    scrollTop: 0,
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: any) {
    // 创建 store 绑定
    (this as any).storeBindings = createStoreBindings(this, {
      store: productsStore,
      fields: ["products", "pagination", "loading", "error", "filterOptions"],
      actions: ["fetchProducts", "fetchFilterOptions"],
    });

    // 绑定 user store
    (this as any).userStoreBindings = createStoreBindings(this, {
      store: userStore,
      fields: ["isLoggedIn", "user"],
      actions: [],
    });

    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 处理页面参数
    if (options.teaType) {
      this.setData({
        "filters.teaType": options.teaType,
      });
    }

    if (options.brandId) {
      this.setData({
        "filters.brandId": parseInt(options.brandId),
      });
    }

    // 初始化数据
    this.initData();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时同步TabBar状态
    updateTabBarSelected(this, "/pages/products-list/products-list");
    // 页面显示时可以刷新数据
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清理 store 绑定
    if ((this as any).storeBindings) {
      (this as any).storeBindings.destroyStoreBindings();
    }
    if ((this as any).userStoreBindings) {
      (this as any).userStoreBindings.destroyStoreBindings();
    }
    if ((this as any).uiStoreBindings) {
      (this as any).uiStoreBindings.destroyStoreBindings();
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.handleRefresh();
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    this.loadMore();
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: "精选好茶 - 发现更多优质茶叶",
      path: "/pages/products-list/products-list",
    };
  },

  /**
   * 初始化数据
   */
  async initData() {
    try {
      // 显示全局 loading
      uiStore.showLoading("加载中...");

      // 获取筛选选项
      await (this as any).fetchFilterOptions();

      // 获取商品列表
      await this.loadProducts();
    } catch (error) {
      this.showToast("加载失败，请重试", "error");
    } finally {
      // 隐藏全局 loading
      uiStore.hideLoading();
    }
  },

  /**
   * 加载商品列表
   */
  async loadProducts(isLoadMore = false) {
    const { filters, ordering } = this.data;
    const currentPage = isLoadMore ? productsStore.pagination.page + 1 : 1;

    try {
      const params = {
        page: currentPage,
        pageSize: 20,
        ordering,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== null && v !== "")),
      };

      // 如果是加载更多，先保存当前列表
      const currentProducts = isLoadMore ? [...productsStore.products] : [];

      const result = await (this as any).fetchProducts(params);

      if (result) {
        // 如果是加载更多，需要追加到现有列表
        if (isLoadMore && result.list && result.list.length > 0) {
          productsStore.products = [...currentProducts, ...result.list];
        }

        // 根据 total 判断是否还有更多数据
        // 计算方式：当前已加载数量 vs 总数量
        const currentCount = productsStore.products.length;
        const total = result.total || productsStore.pagination.total || 0;

        // 如果返回的列表为空，或者已加载数量 >= 总数量，说明没有更多了
        const hasMore = result.list && result.list.length > 0 && currentCount < total;

        this.setData({ hasMore });
      } else {
        // API 返回 null 或 undefined，没有更多数据
        this.setData({ hasMore: false });
      }

      return result;
    } catch (error: any) {
      throw error;
    }
  },

  /**
   * 下拉刷新
   */
  async handleRefresh() {
    this.setData({ refreshing: true });

    try {
      await this.loadProducts(false);
      this.showToast("刷新成功", "success");
    } catch (error) {
      this.showToast("刷新失败，请重试", "error");
    } finally {
      this.setData({ refreshing: false });
      wx.stopPullDownRefresh();
    }
  },

  /**
   * 加载更多
   */
  async loadMore() {
    const { loadingMore, hasMore } = this.data;
    const { loading } = productsStore;

    // 如果正在加载或没有更多数据，则不处理
    if (loadingMore || !hasMore || loading.products) {
      return;
    }

    this.setData({ loadingMore: true });

    try {
      await this.loadProducts(true);
    } catch (error) {
      this.showToast("加载更多失败", "error");
    } finally {
      this.setData({ loadingMore: false });
    }
  },

  /**
   * 切换排序
   */
  onOrderingChange(event: any) {
    const { index } = event.currentTarget.dataset;
    const ordering = this.data.orderingOptions[index].value;

    // 如果点击的是当前已选中的项，不做任何操作
    if (this.data.activeOrderingIndex === index) {
      return;
    }

    this.setData({
      ordering,
      activeOrderingIndex: index,
    });

    // 重新加载数据
    this.loadProducts(false);
  },

  /**
   * 显示筛选弹窗
   */
  showFilterDialog() {
    // 隐藏自定义 TabBar，避免弹窗被挡住
    try {
      const tabbar = (this as any).getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: true });
      }
    } catch (e) {
      // 静默处理错误
    }
    this.setData({ showFilterPopup: true });
  },

  /**
   * 隐藏筛选弹窗
   */
  hideFilterDialog() {
    this.setData({ showFilterPopup: false });
    // 恢复显示自定义 TabBar
    try {
      const tabbar = (this as any).getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: false });
      }
    } catch (e) {
      // 静默处理错误
    }
  },

  /**
   * 应用筛选条件
   */
  applyFilters() {
    this.hideFilterDialog();

    // 重新加载数据
    this.loadProducts(false);
  },

  /**
   * 重置筛选条件
   */
  resetFilters() {
    this.setData({
      filters: {
        teaType: "",
        brandId: null,
        originId: null,
        priceMin: null,
        priceMax: null,
      },
    });

    this.hideFilterDialog();
    this.loadProducts(false);
  },

  /**
   * 选择茶叶类型
   */
  onTeaTypeSelect(event: any) {
    const { type } = event.currentTarget.dataset;
    const currentType = this.data.filters.teaType;

    this.setData({
      "filters.teaType": currentType === type ? "" : type,
    });
  },

  /**
   * 选择品牌
   */
  onBrandSelect(event: any) {
    const { id } = event.currentTarget.dataset;
    const currentBrandId = this.data.filters.brandId;

    this.setData({
      "filters.brandId": currentBrandId === id ? null : id,
    });
  },

  /**
   * 选择价格区间
   */
  onPriceRangeSelect(event: any) {
    const { min, max } = event.currentTarget.dataset;
    const currentMin = this.data.filters.priceMin;
    const currentMax = this.data.filters.priceMax;

    // 如果当前已选择相同区间，则取消选择
    if (currentMin === min && currentMax === max) {
      this.setData({
        "filters.priceMin": null,
        "filters.priceMax": null,
      });
    } else {
      this.setData({
        "filters.priceMin": min,
        "filters.priceMax": max,
      });
    }
  },

  /**
   * 商品卡片点击
   */
  onProductTap(event: any) {
    const { product } = event.detail as { product: Product };

    // 检查登录状态
    if (!this.checkLoginRequired()) return;

    wx.navigateTo({
      url: `/subpackages/product/pages/product-detail/product-detail?id=${product.id}`,
    });
  },

  /**
   * 商品按钮点击（立即购买）
   */
  onProductButtonTap(event: any) {
    const { product } = event.detail as { product: Product };

    // 检查登录状态，登录成功后跳转到商品详情页
    if (!this.checkLoginRequired(() => {
      wx.navigateTo({
        url: `/subpackages/product/pages/product-detail/product-detail?id=${product.id}`,
      });
    })) return;
  },

  /**
   * 检查登录状态
   * @param pendingAction 登录成功后需要执行的回调函数
   */
  checkLoginRequired(pendingAction?: () => void): boolean {
    const that = this as any;
    if (!that.data.isLoggedIn) {
      this.showLoginGuide(pendingAction);
      return false;
    }
    return true;
  },

  /**
   * 显示登录引导弹窗
   * @param pendingAction 登录成功后需要执行的回调函数
   */
  showLoginGuide(pendingAction?: () => void) {
    // 保存待执行的操作
    if (pendingAction) {
      this.setData({
        pendingActionAfterLogin: pendingAction,
      });
    }

    // 隐藏自定义 TabBar，避免弹窗被挡住
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: true });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: true,
    });
  },

  /**
   * 隐藏登录引导弹窗
   */
  hideLoginGuide() {
    // 恢复显示自定义 TabBar
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: false });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: false,
    });
  },

  /**
   * 处理登录引导弹窗的登录事件
   */
  handleLogin(e: any) {
    // 隐藏弹窗
    this.hideLoginGuide();

    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      this.showToast("登录数据获取失败", "error");
      return;
    }

    // 构造正确的事件对象格式给登录处理方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData,
    };

    // 处理登录逻辑
    this.processLogin(phoneAuthEvent);
  },

  /**
   * 处理登录逻辑
   */
  async processLogin(e: any) {
    const that = this as any;

    if (!e || !e.detail) {
      that.showToast?.("授权数据获取失败", "error");
      return;
    }

    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      that.showToast?.("需要手机号授权", "warning");
      return;
    }

    // 显示加载状态（使用全局 loading）
    uiStore.showLoading("登录中...");

    try {
      // 获取登录凭证
      const loginRes = await new Promise<any>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject,
        });
      });

      if (!loginRes.code) {
        throw new Error("登录凭证获取失败");
      }

      // 调用登录API
      const response = await AuthApi.wechatLogin({
        code: loginRes.code,
        encryptedData: e.detail?.encryptedData,
        iv: e.detail?.iv,
        userInfo: e.detail?.userInfo
          ? {
              nickName: e.detail.userInfo.nickName,
              avatarUrl: e.detail.userInfo.avatarUrl,
              gender: e.detail.userInfo.gender,
            }
          : undefined,
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || "登录失败");
      }

      const data = response.data;

      // 设置用户数据
      userStore.setUser(data.user as any);
      userStore.setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      uiStore.hideLoading();
      that.showToast("登录成功", "success");
      // 登录成功后获取优惠券数量
      couponsStore.fetchSummary({ skipCache: true }).catch(() => {
        // 静默处理错误
      });

      // 执行登录前保存的操作
      if (that.data.pendingActionAfterLogin) {
        const action = that.data.pendingActionAfterLogin;
        // 清空保存的操作
        that.setData({ pendingActionAfterLogin: null });
        // 延迟执行，确保登录成功提示显示后再执行
        setTimeout(() => {
          try {
            action();
          } catch (error) {
            console.error("执行登录后操作失败:", error);
          }
        }, 500);
      }

    } catch (error: any) {
      uiStore.hideLoading();
      that.showToast(error?.message || "登录失败", "error");
    }
  },

  /**
   * 跳转到搜索页面
   */
  goToSearch() {
    // 未登录先弹出登录引导，登录成功后跳转到搜索页面
    if (!this.checkLoginRequired(() => {
      wx.navigateTo({
        url: "/subpackages/product/pages/product-search/product-search",
      });
    })) return;
  },

  /**
   * 显示Toast提示
   */
  showToast(message: string, type: "success" | "error" | "warning" | "info" = "success") {
    this.setData({
      toastConfig: {
        visible: true,
        message,
        type,
      },
    });

    // 自动隐藏
    setTimeout(() => {
      this.setData({
        "toastConfig.visible": false,
      });
    }, 2000);
  },

  /**
   * 处理Toast关闭
   */
  onToastClose() {
    this.setData({
      "toastConfig.visible": false,
    });
  },

  /**
   * 页面滚动事件
   */
  onPageScroll(event: any) {
    const scrollTop = event.detail.scrollTop || 0;
    // 当滚动超过 500rpx 时显示回到顶部按钮
    this.setData({
      showBackToTop: scrollTop > 250, // 250px 约等于 500rpx
    });
  },

  /**
   * 回到顶部
   */
  scrollToTop() {
    // 直接设置 scrollTop 为 0 回到顶部
    this.setData({
      scrollTop: 0,
      showBackToTop: false,
    });
  },
});
