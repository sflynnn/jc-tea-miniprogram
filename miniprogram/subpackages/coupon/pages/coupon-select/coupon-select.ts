import { storeBindingsBehavior, createStoreBindings } from "../../../../store/index";
import { couponsStore } from "../../../../store/coupons";
import { type UserCoupon } from "../../../../services/api/coupons";

interface PageOptions {
  orderAmount?: string;
  productIds?: string;
  categoryIds?: string;
  selectedCouponId?: string;
}

Page({
  behaviors: [storeBindingsBehavior],

  storeBindings: null as any,

  /**
   * 页面的初始数据
   */
  data: {
    // 订单信息
    orderAmount: 0,
    productIds: [] as number[],
    categoryIds: [] as number[],
    
    // 可用优惠券列表
    availableCoupons: [] as UserCoupon[],
    
    // 推荐的最优优惠券
    bestCoupon: null as { couponId: number; maxDiscount: string } | null,
    
    // 当前选中的优惠券ID
    selectedCouponId: null as number | null,
    
    // 加载状态
    loading: false,
    validating: false,
    
    // 错误信息
    error: null as string | null,
    
    // Toast 配置
    toastConfig: {
      visible: false,
      message: '',
      type: 'success' as 'success' | 'error' | 'warning' | 'info'
    },
    
    // 优惠券验证结果
    validationResult: null as { canUse: number; expectedDiscount: string } | null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: PageOptions) {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: couponsStore,
      fields: ['selectedCoupon'],
      actions: []
    });

    // 解析页面参数
    this.parseOptions(options);
    
    // 加载可用优惠券
    this.loadAvailableCoupons();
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
   * 解析页面参数
   */
  parseOptions(options: PageOptions) {
    const orderAmount = parseFloat(options.orderAmount || '0');
    const productIds = options.productIds ? JSON.parse(options.productIds) : [];
    const categoryIds = options.categoryIds ? JSON.parse(options.categoryIds) : [];
    const selectedCouponId = options.selectedCouponId ? parseInt(options.selectedCouponId) : null;
    
    this.setData({
      orderAmount,
      productIds,
      categoryIds,
      selectedCouponId
    });
  },

  /**
   * 加载可用优惠券
   */
  async loadAvailableCoupons() {
    const { orderAmount, productIds, categoryIds } = this.data;
    
    if (orderAmount <= 0) {
      this.setData({ error: '订单金额无效' });
      return;
    }
    
    this.setData({ loading: true, error: null });
    
    try {
      const result = await couponsStore.getAvailableCoupons({
        orderAmount,
        productIds: productIds.length > 0 ? productIds : undefined,
        categoryIds: categoryIds.length > 0 ? categoryIds : undefined
      });
      
      this.setData({
        availableCoupons: result.availableCoupons,
        bestCoupon: result.bestCoupon
      });
      
      // 如果有推荐优惠券且用户没有预选，则自动选中推荐的
      if (result.bestCoupon && !this.data.selectedCouponId) {
        this.setData({ selectedCouponId: result.bestCoupon.couponId });
      }
      
    } catch (error: any) {
      console.error('加载可用优惠券失败:', error);
      this.setData({ error: error.message || '加载失败，请重试' });
    } finally {
      this.setData({ loading: false });
    }
  },

  /**
   * 处理优惠券选择
   */
  async onCouponSelect(event: any) {
    const { coupon } = event.detail as { coupon: UserCoupon };
    const { selectedCouponId } = this.data;
    
    // 如果点击的是已选中的优惠券，则取消选择
    if (selectedCouponId === coupon.id) {
      this.setData({ 
        selectedCouponId: null,
        validationResult: null
      });
      return;
    }
    
    // 选择新的优惠券
    this.setData({ selectedCouponId: coupon.id });
    
    // 验证优惠券可用性
    await this.validateSelectedCoupon(coupon);
  },

  /**
   * 验证选中的优惠券
   */
  async validateSelectedCoupon(coupon: UserCoupon) {
    const { orderAmount, productIds, categoryIds } = this.data;
    
    this.setData({ validating: true });
    
    try {
      const result = await couponsStore.validateCoupon(coupon.id, {
        orderAmount,
        productIds: productIds.length > 0 ? productIds : undefined,
        categoryIds: categoryIds.length > 0 ? categoryIds : undefined
      });
      
      this.setData({ validationResult: result });
      
      if (result.canUse === 0) {
        this.showToast('该优惠券不可用', 'warning');
      }
      
    } catch (error: any) {
      console.error('验证优惠券失败:', error);
      this.showToast(error.message || '验证失败', 'error');
      this.setData({ 
        selectedCouponId: null,
        validationResult: null
      });
    } finally {
      this.setData({ validating: false });
    }
  },

  /**
   * 确认选择优惠券
   */
  onConfirmSelect() {
    const { selectedCouponId, availableCoupons, validationResult } = this.data;
    
    if (selectedCouponId) {
      const coupons = availableCoupons || [];
      const selectedCoupon = coupons.find(c => c && c.id === selectedCouponId);
      
      if (!selectedCoupon) {
        this.showToast('优惠券信息错误', 'error');
        return;
      }
      
      if (validationResult && validationResult.canUse === 0) {
        this.showToast('所选优惠券不可用', 'error');
        return;
      }
      
      // 保存选中的优惠券到 store
      couponsStore.setSelectedCoupon(selectedCoupon);
      
      // 返回上一页并传递结果
      const pages = getCurrentPages();
      const prevPage = pages[pages.length - 2];
      
      if (prevPage) {
        prevPage.setData({
          selectedCoupon: selectedCoupon,
          expectedDiscount: validationResult?.expectedDiscount || selectedCoupon.expectedDiscount || '0.00'
        });
      }
      
      wx.navigateBack({
        success: () => {
          // 触发页面事件（如果需要）
          if (prevPage && typeof prevPage.onCouponSelected === 'function') {
            prevPage.onCouponSelected({
              coupon: selectedCoupon,
              discount: validationResult?.expectedDiscount || selectedCoupon.expectedDiscount || '0.00'
            });
          }
        }
      });
    } else {
      // 不使用优惠券
      couponsStore.setSelectedCoupon(null);
      
      const pages = getCurrentPages();
      const prevPage = pages[pages.length - 2];
      
      if (prevPage) {
        prevPage.setData({
          selectedCoupon: null,
          expectedDiscount: '0.00'
        });
      }
      
      wx.navigateBack({
        success: () => {
          if (prevPage && typeof prevPage.onCouponSelected === 'function') {
            prevPage.onCouponSelected({
              coupon: null,
              discount: '0.00'
            });
          }
        }
      });
    }
  },

  /**
   * 取消选择
   */
  onCancel() {
    wx.navigateBack();
  },

  /**
   * 跳转到优惠券中心
   */
  goToCouponCenter() {
    wx.navigateTo({
      url: '/pages/coupon-center/coupon-center'
    });
  },

  /**
   * 处理优惠券详情查看
   */
  onCouponDetail(event: any) {
    const { coupon } = event.detail as { coupon: UserCoupon };
    
    wx.navigateTo({
      url: `/subpackages/coupon/pages/coupon-detail/coupon-detail?type=user&id=${coupon.id}`
    });
  },

  /**
   * 刷新数据
   */
  onRefresh() {
    this.loadAvailableCoupons();
  },

  /**
   * 判断优惠券是否为推荐的最优优惠券
   */
  isBestCoupon(couponId: number): boolean {
    const { bestCoupon } = this.data;
    return bestCoupon?.couponId === couponId;
  },

  /**
   * 获取优惠券的显示状态
   */
  getCouponDisplayStatus(coupon: UserCoupon) {
    const { selectedCouponId, validationResult } = this.data;
    
    if (selectedCouponId === coupon.id) {
      if (validationResult) {
        return validationResult.canUse === 1 ? 'selected' : 'invalid';
      }
      return 'validating';
    }
    
    return 'normal';
  },

  /**
   * 显示Toast提示
   */
  showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    this.setData({
      toastConfig: {
        visible: true,
        message,
        type
      }
    });

    // 自动隐藏
    setTimeout(() => {
      this.setData({
        'toastConfig.visible': false
      });
    }, 2000);
  },

  /**
   * 处理Toast关闭
   */
  onToastClose() {
    this.setData({
      'toastConfig.visible': false
    });
  }
});
