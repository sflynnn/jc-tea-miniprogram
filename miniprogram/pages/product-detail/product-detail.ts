/**
 * 商品详情页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { productsStore } from "../../store/products";
import type { ProductDetail, ProductSpecification } from "../../services/api/products";

Page({
  behaviors: [storeBindingsBehavior],

  /**
   * 页面的初始数据
   */
  data: {
    // 商品ID
    productId: 0,
    
    // 当前选中的图片索引
    currentImageIndex: 0,
    
    // 当前选中的规格
    selectedSpec: null as ProductSpecification | null,
    
    // 是否显示规格弹窗
    showSpecPopup: false,
    
    // 购买数量
    quantity: 1,
    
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
  async onLoad(options: any) {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: productsStore,
      fields: ["productDetail", "relatedProducts", "loading", "error"],
      actions: ["fetchProductDetail", "fetchRelatedProducts", "clearProductDetail"],
    });

    // 获取商品ID
    const productId = parseInt(options.id);
    if (!productId) {
      wx.showToast({
        title: "商品不存在",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({ productId });

    // 初始化数据
    await this.initData(productId);
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清理数据
    this.clearProductDetail();
    
    // 清理 store 绑定
    if (this.storeBindings) {
      this.storeBindings.destroyStoreBindings();
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const product = productsStore.productDetail;
    return {
      title: product ? `${product.name} - ${product.teaTypeDisplay}` : "商品详情",
      path: `/pages/product-detail/product-detail?id=${this.data.productId}`,
      imageUrl: product?.primaryImage,
    };
  },

  /**
   * 初始化数据
   */
  async initData(productId: number) {
    try {
      wx.showLoading({ title: "加载中..." });
      
      // 获取商品详情
      const detail = await this.fetchProductDetail(productId);
      
      // 获取相关商品
      this.fetchRelatedProducts(productId).catch(err => {
        console.error("获取相关商品失败:", err);
      });
      
      // 选择默认规格
      if (detail && detail.specifications && detail.specifications.length > 0) {
        const defaultSpec = detail.specifications.find(spec => spec.isDefault === 1) 
          || detail.specifications[0];
        this.setData({ selectedSpec: defaultSpec });
        
        // 调试：打印价格信息
        console.log('商品详情价格调试:', {
          productName: detail.name,
          minPrice: detail.minPrice,
          maxPrice: detail.maxPrice,
          selectedSpec: defaultSpec,
          salePrice: defaultSpec?.salePrice,
          marketPrice: defaultSpec?.marketPrice,
        });
      } else {
        console.log('商品详情价格调试 - 无规格:', {
          productName: detail?.name,
          minPrice: detail?.minPrice,
          maxPrice: detail?.maxPrice,
        });
      }
      
      wx.hideLoading();
    } catch (error: any) {
      wx.hideLoading();
      console.error("初始化数据失败:", error);
      wx.showModal({
        title: "加载失败",
        content: error.message || "商品信息加载失败，请重试",
        confirmText: "返回",
        showCancel: false,
        success: () => {
          wx.navigateBack();
        },
      });
    }
  },

  /**
   * 轮播图变化
   */
  onSwiperChange(event: any) {
    this.setData({
      currentImageIndex: event.detail.current,
    });
  },

  /**
   * 图片预览
   */
  previewImage(event: any) {
    const { index } = event.currentTarget.dataset;
    const product = productsStore.productDetail;
    if (!product || !product.images) return;
    
    const urls = product.images.map(img => img.imageUrl);
    wx.previewImage({
      current: urls[index],
      urls,
    });
  },

  /**
   * 选择规格
   */
  onSpecSelect(event: any) {
    const { spec } = event.currentTarget.dataset;
    this.setData({ selectedSpec: spec });
  },

  /**
   * 显示规格弹窗
   */
  showSpecDialog() {
    this.setData({ showSpecPopup: true });
  },

  /**
   * 隐藏规格弹窗
   */
  hideSpecDialog() {
    this.setData({ showSpecPopup: false });
  },

  /**
   * 数量变化
   */
  onQuantityChange(event: any) {
    const { value } = event.detail;
    this.setData({ quantity: value });
  },

  /**
   * 立即购买
   */
  buyNow() {
    const { selectedSpec, quantity } = this.data;
    const product = productsStore.productDetail;
    
    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }
    
    if (!selectedSpec) {
      this.showToast("请选择商品规格", "warning");
      this.showSpecDialog();
      return;
    }
    
    // TODO: 跳转到订单确认页面
    wx.showToast({
      title: "即将跳转到订单页面",
      icon: "none",
    });
  },

  /**
   * 加入购物车
   */
  addToCart() {
    const { selectedSpec, quantity } = this.data;
    const product = productsStore.productDetail;
    
    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }
    
    if (!selectedSpec) {
      this.showToast("请选择商品规格", "warning");
      this.showSpecDialog();
      return;
    }
    
    // TODO: 添加到购物车
    this.showToast("已添加到购物车", "success");
  },

  /**
   * 查看相关商品
   */
  onRelatedProductTap(event: any) {
    const { id } = event.currentTarget.dataset;
    
    // 跳转到商品详情页
    wx.redirectTo({
      url: `/pages/product-detail/product-detail?id=${id}`,
    });
  },

  /**
   * 联系客服
   */
  contactService() {
    wx.showToast({
      title: "即将打开客服",
      icon: "none",
    });
  },

  /**
   * 返回首页
   */
  goToHome() {
    wx.switchTab({
      url: "/pages/index/index",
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

