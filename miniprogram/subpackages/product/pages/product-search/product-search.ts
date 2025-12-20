/**
 * 商品搜索页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../../../store/index";
import { productsStore } from "../../../../store/products";
import type { Product } from "../../../../services/api/products";

Page({
  behaviors: [storeBindingsBehavior],

  /**
   * 页面的初始数据
   */
  data: {
    // 搜索关键词
    searchKeyword: "",

    // 搜索历史
    searchHistory: [] as string[],

    // 热门搜索
    hotSearches: ["龙井", "普洱", "铁观音", "红茶", "绿茶", "白茶"],

    // 是否显示搜索结果
    showResults: false,

    // 下拉刷新状态
    refreshing: false,

    // 是否正在加载更多
    loadingMore: false,

    // 是否还有更多数据
    hasMore: true,

    // Toast 配置
    toastConfig: {
      visible: false,
      message: "",
      type: "success" as "success" | "error" | "warning" | "info",
    },
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    // 创建 store 绑定
    (this as any).storeBindings = createStoreBindings(this, {
      store: productsStore,
      fields: ["searchResults", "searchSuggestions", "pagination", "loading", "error"],
      actions: ["searchProducts", "fetchSearchSuggestions", "clearSearchResults"],
    });

    // 加载搜索历史
    this.loadSearchHistory();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 自动聚焦搜索框
    this.setData({ searchKeyword: "" });
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清理搜索结果
    (this as any).clearSearchResults();

    // 清理 store 绑定
    if ((this as any).storeBindings) {
      (this as any).storeBindings.destroyStoreBindings();
    }
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    if (this.data.showResults) {
      this.loadMore();
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: "搜索好茶 - 发现更多优质茶叶",
      path: "/subpackages/product/pages/product-search/product-search",
    };
  },

  /**
   * 搜索输入变化
   */
  onSearchInput(event: any) {
    const { value } = event.detail;
    this.setData({ searchKeyword: value });

    // 获取搜索建议
    if (value.trim().length > 0) {
      (this as any).fetchSearchSuggestions(value);
    }
  },

  /**
   * 搜索确认
   */
  onSearchConfirm(event?: any) {
    const keyword = event ? event.detail.value : this.data.searchKeyword;

    if (!keyword || keyword.trim().length === 0) {
      this.showToast("请输入搜索关键词", "warning");
      return;
    }

    // 保存到搜索历史
    this.saveSearchHistory(keyword);

    // 执行搜索
    this.performSearch(keyword);
  },

  /**
   * 执行搜索
   */
  async performSearch(keyword: string) {
    this.setData({
      searchKeyword: keyword,
      showResults: true,
    });

    try {
      const result = await (this as any).searchProducts(keyword, {
        page: 1,
        pageSize: 20,
      });

      // 更新是否还有更多数据 - 使用总数判断更准确
      const currentCount = result?.list?.length || 0;
      const total = result?.total || 0;
      const hasMore = currentCount > 0 && currentCount < total;
      this.setData({ hasMore });
    } catch (error: any) {
      // 静默处理错误
      this.showToast(error.message || "搜索失败", "error");
    }
  },

  /**
   * 加载更多
   */
  async loadMore() {
    const { loadingMore, hasMore, searchKeyword } = this.data;
    const { loading } = productsStore;

    // 如果正在加载或没有更多数据，则不处理
    if (loadingMore || !hasMore || loading.search || !searchKeyword) {
      return;
    }

    this.setData({ loadingMore: true });

    try {
      const currentPage = productsStore.pagination.page;
      const result = await (this as any).searchProducts(searchKeyword, {
        page: currentPage + 1,
        pageSize: 20,
      });

      // 更新是否还有更多数据 - 使用总数判断更准确
      const currentCount = productsStore.searchResults?.length || 0;
      const total = result?.total || productsStore.pagination.total || 0;
      const hasMore = currentCount > 0 && currentCount < total;
      this.setData({ hasMore });
    } catch (error) {
      // 静默处理错误
      this.showToast("加载更多失败", "error");
    } finally {
      this.setData({ loadingMore: false });
    }
  },

  /**
   * 点击搜索建议
   */
  onSuggestionTap(event: any) {
    const { keyword } = event.currentTarget.dataset;
    this.setData({ searchKeyword: keyword });
    this.onSearchConfirm();
  },

  /**
   * 点击历史记录
   */
  onHistoryTap(event: any) {
    const { keyword } = event.currentTarget.dataset;
    this.setData({ searchKeyword: keyword });
    this.onSearchConfirm();
  },

  /**
   * 点击热门搜索
   */
  onHotSearchTap(event: any) {
    const { keyword } = event.currentTarget.dataset;
    this.setData({ searchKeyword: keyword });
    this.onSearchConfirm();
  },

  /**
   * 清空搜索历史
   */
  clearHistory() {
    wx.showModal({
      title: "提示",
      content: "确定要清空搜索历史吗？",
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync("searchHistory");
          this.setData({ searchHistory: [] });
          this.showToast("已清空搜索历史", "success");
        }
      },
    });
  },

  /**
   * 返回
   */
  onBack() {
    if (this.data.showResults) {
      this.setData({ showResults: false });
      // 通过 storeBindings 注入的 action，在运行时存在，但 TS 类型上不可见
      (this as any).clearSearchResults();
    } else {
      wx.navigateBack();
    }
  },

  /**
   * 顶部导航栏返回：统一返回商品列表页
   */
  onNavBack() {
    // 商品列表是 TabBar 页面，这里使用 switchTab 返回
    wx.switchTab({
      url: "/pages/products-list/products-list",
    });
  },

  /**
   * 取消搜索
   */
  onCancel() {
    this.setData({
      searchKeyword: "",
      showResults: false,
    });
    (this as any).clearSearchResults();
  },

  /**
   * 商品卡片点击
   */
  onProductTap(event: any) {
    const { product } = event.detail as { product: Product };

    wx.navigateTo({
      url: `/subpackages/product/pages/product-detail/product-detail?id=${product.id}`,
    });
  },

  /**
   * 加载搜索历史
   */
  loadSearchHistory() {
    try {
      const history = wx.getStorageSync("searchHistory") || [];
      this.setData({ searchHistory: history.slice(0, 10) }); // 最多10条
    } catch (error) {
      // 静默处理错误
    }
  },

  /**
   * 保存搜索历史
   */
  saveSearchHistory(keyword: string) {
    try {
      let history = wx.getStorageSync("searchHistory") || [];

      // 移除重复项
      history = history.filter((item: string) => item !== keyword);

      // 添加到开头
      history.unshift(keyword);

      // 最多保存10条
      history = history.slice(0, 10);

      wx.setStorageSync("searchHistory", history);
      this.setData({ searchHistory: history });
    } catch (error) {
      // 静默处理错误
    }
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
});
