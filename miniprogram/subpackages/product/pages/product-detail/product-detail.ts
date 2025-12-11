/**
 * 商品详情页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../../../store/index";
import { productsStore } from "../../../../store/products";
import type { ProductSpecification } from "../../../../services/api/products";
import { cartApi } from "../../../../services/api/index";

Page({
  behaviors: [storeBindingsBehavior],

  // Store 绑定（在 onLoad 中初始化）
  storeBindings: null as any,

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
    
    // 自动滚动相关数据
    displayRelatedProducts: [] as any[], // 用于显示的相关商品列表（包含重复项）
    isRelatedScrollPaused: false, // 是否暂停滚动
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
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时启动自动滚动
    setTimeout(() => {
      this.startRelatedAutoScroll();
    }, 500);
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 页面隐藏时停止自动滚动
    this.stopRelatedAutoScroll();
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 页面卸载时停止自动滚动
    this.stopRelatedAutoScroll();
    
    // 清理数据
    (this as any).clearProductDetail();
    
    // 清理 store 绑定
    if (this.storeBindings) {
      this.storeBindings.destroyStoreBindings();
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage(): any {
    const product = productsStore.productDetail;
    return {
      title: product ? `${product.name} - ${product.teaTypeDisplay}` : "商品详情",
      path: `/subpackages/product/pages/product-detail/product-detail?id=${this.data.productId}`,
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
      const detail = await (this as any).fetchProductDetail(productId);
      
      // 获取相关商品
      (this as any).fetchRelatedProducts(productId).then(() => {
        // 等待 store 绑定同步数据
        setTimeout(() => {
          // 初始化显示商品列表（相关商品）
          this.initDisplayRelatedProducts();
          // 延迟启动自动滚动，确保DOM完全渲染
          setTimeout(() => {
            this.startRelatedAutoScroll();
          }, 1000);
        }, 100);
      }).catch((err: any) => {
        console.error("获取相关商品失败:", err);
      });
      
      // 选择默认规格
      if (detail && detail.specifications && detail.specifications.length > 0) {
        const defaultSpec = detail.specifications.find((spec: ProductSpecification) => spec.isDefault === 1) 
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
    const { selectedSpec } = this.data;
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
  async addToCart() {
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

    // 验证数量
    if (quantity < 1 || quantity > 99) {
      this.showToast("购买数量必须在1-99之间", "warning");
      return;
    }

    // 验证库存（如果规格有库存信息则验证，否则由后端验证）
    if (selectedSpec.stock !== undefined && quantity > selectedSpec.stock) {
      this.showToast(`库存不足，最多可购买 ${selectedSpec.stock} 件`, "warning");
      return;
    }

    try {
      // 调用添加购物车接口
      const response = await cartApi.addToCart({
        specificationId: selectedSpec.id,
        quantity: quantity,
      });

      if (response.code === '0000') {
        // 添加成功
        this.showToast("已添加到购物车", "success");
        // 关闭规格弹窗
        this.hideSpecDialog();
        // 重置数量为1
        this.setData({ quantity: 1 });
      } else {
        // 处理业务错误
        this.showToast(response.message || "添加失败", "error");
      }
    } catch (error: any) {
      console.error("[Cart] 添加购物车失败:", error);
      // 处理错误信息
      let errorMessage = "添加失败，请重试";
      if (error.message) {
        errorMessage = error.message;
      } else if (error.errMsg) {
        // 网络错误
        if (error.errMsg.includes("timeout")) {
          errorMessage = "请求超时，请重试";
        } else if (error.errMsg.includes("fail")) {
          errorMessage = "网络连接失败，请检查网络";
        }
      }
      this.showToast(errorMessage, "error");
    }
  },

  /**
   * 查看相关商品
   */
  onRelatedProductTap(event: any) {
    const { id } = event.currentTarget.dataset;
    
    // 跳转到商品详情页
    wx.redirectTo({
      url: `/subpackages/product/pages/product-detail/product-detail?id=${id}`,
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

  /**
   * 初始化显示相关商品列表
   */
  initDisplayRelatedProducts() {
    // 使用 store 中的数据（store 绑定会自动同步到页面 data）
    const products = (this.data as any).relatedProducts || productsStore.relatedProducts || [];
    if (products.length === 0) return;
    
    // 动态重复商品列表2次以支持无限滚动
    const displayProducts: any[] = [];
    for (let i = 0; i < 2; i++) {
      products.forEach((product: any, index: number) => {
        displayProducts.push({
          ...product,
          uniqueId: `${i}-${index}` // 添加唯一标识符
        });
      });
    }
    
    this.setData({
      displayRelatedProducts: displayProducts
    });
  },

  /**
   * 启动相关商品自动滚动
   */
  startRelatedAutoScroll() {
    this.setData({
      isRelatedScrollPaused: false
    });
  },

  /**
   * 停止相关商品自动滚动
   */
  stopRelatedAutoScroll() {
    this.setData({
      isRelatedScrollPaused: true
    });
  },

  /**
   * 处理相关商品手动触摸开始事件
   */
  onRelatedTouchStart() {
    // 用户触摸时暂停动画
    this.stopRelatedAutoScroll();
  },

  /**
   * 处理相关商品手动触摸结束事件
   */
  onRelatedTouchEnd() {
    // 触摸结束后3秒重新启动动画
    setTimeout(() => {
      this.startRelatedAutoScroll();
    }, 3000);
  },
});

