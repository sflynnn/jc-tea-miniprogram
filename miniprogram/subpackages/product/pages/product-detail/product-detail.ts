/**
 * 商品详情页面
 */

import { storeBindingsBehavior, createStoreBindings } from "../../../../store/index";
import { productsStore, uiStore } from "../../../../store/index";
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

    // 操作类型：'cart' 加入购物车，'buy' 立即购买
    actionType: "buy" as "cart" | "buy",

    // Toast 配置
    toastConfig: {
      visible: false,
      message: "",
      type: "success" as "success" | "error" | "warning" | "info",
    },

    // 成功加入购物车弹窗
    showAddCartSuccessModal: false,

    // 回到顶部按钮显示状态
    showBackToTop: false,

    // 滚动位置（用于控制scroll-view回到顶部）
    scrollTop: 0,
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

    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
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
    // 页面显示时的逻辑
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 页面隐藏时的逻辑
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 清理数据
    (this as any).clearProductDetail();

    // 清理 store 绑定
    if (this.storeBindings) {
      this.storeBindings.destroyStoreBindings();
    }
    if ((this as any).uiStoreBindings) {
      (this as any).uiStoreBindings.destroyStoreBindings();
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
      uiStore.showLoading("加载中...");

      // 获取商品详情
      const detail = await (this as any).fetchProductDetail(productId);

      // 获取相关商品
      (this as any).fetchRelatedProducts(productId).catch(() => {
        // 静默处理错误
      });

      // 选择默认规格
      if (detail && detail.specifications && detail.specifications.length > 0) {
        const defaultSpec =
          detail.specifications.find((spec: ProductSpecification) => spec.isDefault === 1) ||
          detail.specifications[0];
        this.setData({ selectedSpec: defaultSpec });
      }

      uiStore.hideLoading();
    } catch (error: any) {
      uiStore.hideLoading();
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

    const urls = product.images.map((img) => img.imageUrl);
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
    this.setData({
      showSpecPopup: false,
      actionType: "buy", // 重置为默认值
    });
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
    const product = productsStore.productDetail;

    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }

    // 设置操作类型为购买，并显示规格弹窗
    this.setData({
      actionType: "buy",
      quantity: 1, // 重置数量
    });
    this.showSpecDialog();
  },

  /**
   * 确认购买（从规格弹窗中调用）
   */
  confirmBuy() {
    const { selectedSpec, quantity } = this.data;
    const product = productsStore.productDetail;

    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }

    if (!selectedSpec) {
      this.showToast("请选择商品规格", "warning");
      return;
    }

    // 验证数量
    if (quantity < 1 || quantity > 99) {
      this.showToast("购买数量必须在1-99之间", "warning");
      return;
    }

    // 验证库存
    if (selectedSpec.stock !== undefined && quantity > selectedSpec.stock) {
      this.showToast(`库存不足，最多可购买 ${selectedSpec.stock} 件`, "warning");
      return;
    }

    // 先跳转到订单确认页面，只传递ID，通过API获取商品信息
    // 跳转后订单页会显示loading
    wx.navigateTo({
      url: `/subpackages/order/pages/order-confirm/order-confirm?productId=${product.id}&specificationId=${selectedSpec.id}&quantity=${quantity}`,
      success: () => {
        // 跳转成功后再关闭规格弹窗（避免弹窗关闭动画影响跳转速度）
        this.hideSpecDialog();
      },
      fail: () => {
        // 跳转失败也关闭弹窗
        this.hideSpecDialog();
      },
    });
  },

  /**
   * 加入购物车
   */
  addToCart() {
    const product = productsStore.productDetail;

    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }

    // 设置操作类型为加入购物车，并显示规格弹窗
    this.setData({
      actionType: "cart",
      quantity: 1, // 重置数量
    });
    this.showSpecDialog();
  },

  /**
   * 确认加入购物车（从规格弹窗中调用）
   */
  async confirmAddToCart() {
    const { selectedSpec, quantity } = this.data;
    const product = productsStore.productDetail;

    if (!product) {
      this.showToast("商品信息加载中", "warning");
      return;
    }

    if (!selectedSpec) {
      this.showToast("请选择商品规格", "warning");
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

      if (response.code === "0000") {
        // 添加成功，显示成功弹窗
        this.setData({ showAddCartSuccessModal: true });
        // 关闭规格弹窗
        this.hideSpecDialog();
        // 重置数量为1
        this.setData({ quantity: 1 });
      } else {
        // 处理业务错误
        this.showToast(response.message || "添加失败", "error");
      }
    } catch (error: any) {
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
   * 关闭成功加入购物车弹窗
   */
  hideAddCartSuccessModal(event?: any) {
    // 处理 t-popup 的 visible-change 事件
    if (event && event.detail && event.detail.visible === false) {
      this.setData({ showAddCartSuccessModal: false });
    } else {
      this.setData({ showAddCartSuccessModal: false });
    }
  },

  /**
   * 再逛逛 - 关闭弹窗继续浏览
   */
  onContinueShopping() {
    this.hideAddCartSuccessModal();
  },

  /**
   * 前往购物车
   */
  goToCart() {
    this.hideAddCartSuccessModal();
    wx.switchTab({
      url: "/pages/cart-list/cart-list",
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
