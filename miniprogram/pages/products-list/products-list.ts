/**
 * 商品列表页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { productsStore } from "../../store/products";
import type { Product, TeaType } from "../../services/api/products";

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
    ordering: "-created_at",
    
    // 排序选项
    orderingOptions: [
      { label: "最新", value: "-created_at" },
      { label: "销量", value: "-sale_count" },
      { label: "价格升序", value: "minPrice" },
      { label: "价格降序", value: "-maxPrice" },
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
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: any) {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: productsStore,
      fields: ["products", "pagination", "loading", "error", "filterOptions"],
      actions: ["fetchProducts", "fetchFilterOptions"],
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
    // 页面显示时可以刷新数据
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清理 store 绑定
    if (this.storeBindings) {
      this.storeBindings.destroyStoreBindings();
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
      // 获取筛选选项
      await this.fetchFilterOptions();
      
      // 获取商品列表
      await this.loadProducts();
    } catch (error) {
      console.error("初始化数据失败:", error);
      this.showToast("加载失败，请重试", "error");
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
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, v]) => v !== null && v !== "")
        ),
      };
      
      const result = await this.fetchProducts(params);
      
      // 更新是否还有更多数据
      const hasMore = result && result.list.length === result.pageSize;
      this.setData({ hasMore });
      
      return result;
    } catch (error: any) {
      console.error("加载商品列表失败:", error);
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
      console.error("刷新失败:", error);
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
      console.error("加载更多失败:", error);
      this.showToast("加载更多失败", "error");
    } finally {
      this.setData({ loadingMore: false });
    }
  },

  /**
   * 切换排序
   */
  onOrderingChange(event: any) {
    const { value } = event.detail;
    const ordering = this.data.orderingOptions[value].value;
    
    this.setData({
      ordering,
      activeOrderingIndex: value,
    });
    
    // 重新加载数据
    this.loadProducts(false);
  },

  /**
   * 显示筛选弹窗
   */
  showFilterDialog() {
    this.setData({ showFilterPopup: true });
  },

  /**
   * 隐藏筛选弹窗
   */
  hideFilterDialog() {
    this.setData({ showFilterPopup: false });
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
    
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${product.id}`,
    });
  },

  /**
   * 商品按钮点击（立即购买）
   */
  onProductButtonTap(event: any) {
    const { product } = event.detail as { product: Product };
    
    // 跳转到商品详情页
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${product.id}`,
    });
  },

  /**
   * 跳转到搜索页面
   */
  goToSearch() {
    wx.navigateTo({
      url: "/pages/product-search/product-search",
    });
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

