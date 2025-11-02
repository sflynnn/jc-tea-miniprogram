import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { couponsStore } from "../../store/coupons";
import couponsApi, { type CouponTemplate, type UserCoupon } from "../../services/api/coupons";

interface PageOptions {
  type?: 'template' | 'user';
  id?: string;
}

Page({
  behaviors: [storeBindingsBehavior],
  
  storeBindings: null as any, // 临时声明，在onLoad中初始化

  /**
   * 页面的初始数据
   */
  data: {
    // 页面类型：template(模板详情) | user(用户优惠券详情)
    type: 'user' as 'template' | 'user',
    
    // 优惠券ID
    couponId: 0,
    
    // 优惠券详情数据
    couponDetail: null as CouponTemplate | UserCoupon | null,
    
    // 加载状态
    loading: false,
    receiving: false,
    
    // 错误信息
    error: null as string | null,
    
    // Toast 配置
    toastConfig: {
      visible: false,
      message: '',
      type: 'success' as 'success' | 'error' | 'warning' | 'info'
    },

    // 使用说明
    usageRules: [
      '优惠券仅限本人使用，不可转让',
      '每张优惠券只能使用一次',
      '每个订单只能使用一张优惠券',
      '优惠券不可兑换现金',
      '优惠券过期后不可使用',
      '如有疑问请联系客服'
    ]
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: PageOptions) {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: couponsStore,
      fields: ['loading'],
      actions: ['receiveCoupon']
    });

    // 解析页面参数
    this.parseOptions(options);
    
    // 加载优惠券详情
    this.loadCouponDetail();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 页面显示时更新数据
    this.refreshCouponDetail();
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
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const { couponDetail, type } = this.data;
    
    if (type === 'template' && couponDetail) {
      const templateDetail = couponDetail as CouponTemplate;
      return {
        title: `${templateDetail.name} - 限时优惠券`,
        path: `/pages/coupon-detail/coupon-detail?type=template&id=${templateDetail.id}`
      };
    }
    
    return {
      title: '优惠券详情',
      path: '/pages/coupon-center/coupon-center'
    };
  },

  /**
   * 解析页面参数
   */
  parseOptions(options: PageOptions) {
    const type = options.type || 'user';
    const couponId = parseInt(options.id || '0');
    
    this.setData({
      type,
      couponId
    });

    // 设置页面标题
    const titles = {
      template: '优惠券详情',
      user: '我的优惠券详情'
    };
    
    wx.setNavigationBarTitle({
      title: titles[type]
    });
  },

  /**
   * 加载优惠券详情
   */
  async loadCouponDetail() {
    const { type, couponId } = this.data;
    
    if (!couponId) {
      this.setData({ error: '优惠券ID无效' });
      return;
    }
    
    this.setData({ loading: true, error: null });
    
    try {
      let response;
      
      if (type === 'template') {
        response = await couponsApi.getTemplateDetail(couponId);
      } else {
        response = await couponsApi.getMyCouponDetail(couponId);
      }
      
      if (response.success) {
        this.setData({ couponDetail: response.data });
      } else {
        this.setData({ error: response.message || '加载失败' });
      }
      
    } catch (error: any) {
      console.error('加载优惠券详情失败:', error);
      this.setData({ error: error.message || '加载失败，请重试' });
    } finally {
      this.setData({ loading: false });
    }
  },

  /**
   * 刷新优惠券详情
   */
  refreshCouponDetail() {
    // 从 store 中获取最新数据
    const { type, couponId } = this.data;
    
    if (type === 'template') {
      const templates = couponsStore.templates || [];
      const template = templates.find(t => t && t.id === couponId);
      if (template) {
        this.setData({ couponDetail: template });
      }
    } else {
      const myCoupons = couponsStore.myCoupons || [];
      const userCoupon = myCoupons.find(c => c && c.id === couponId);
      if (userCoupon) {
        this.setData({ couponDetail: userCoupon });
      }
    }
  },

  /**
   * 领取优惠券
   */
  async onReceiveCoupon() {
    const { couponDetail } = this.data;
    
    if (!couponDetail || this.data.type !== 'template') {
      return;
    }
    
    this.setData({ receiving: true });
    
    try {
      await couponsStore.receiveCoupon(couponDetail.id);
      
      this.showToast('领取成功', 'success');
      
      // 延迟跳转到我的优惠券页面
      setTimeout(() => {
        wx.redirectTo({
          url: '/pages/my-coupons/my-coupons?tab=0'
        });
      }, 1500);
      
    } catch (error: any) {
      console.error('领取优惠券失败:', error);
      this.showToast(error.message || '领取失败', 'error');
    } finally {
      this.setData({ receiving: false });
    }
  },

  /**
   * 立即使用优惠券
   */
  onUseCoupon() {
    const { couponDetail } = this.data;
    
    if (!couponDetail || this.data.type !== 'user') {
      return;
    }
    
    const userCoupon = couponDetail as UserCoupon;
    
    if (userCoupon.status !== 1) {
      this.showToast('优惠券不可用', 'warning');
      return;
    }
    
    // 跳转到商品列表或首页
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  /**
   * 查看我的优惠券
   */
  goToMyCoupons() {
    wx.redirectTo({
      url: '/pages/my-coupons/my-coupons'
    });
  },

  /**
   * 前往优惠券中心
   */
  goToCouponCenter() {
    wx.redirectTo({
      url: '/pages/coupon-center/coupon-center'
    });
  },

  /**
   * 重新加载
   */
  onRetry() {
    this.loadCouponDetail();
  },

  /**
   * 格式化优惠券显示文案
   */
  formatDiscountText(coupon: UserCoupon | CouponTemplate): string {
    if (!coupon) return '';
    
    const { couponType, discountAmount, discountRate, minAmount } = coupon;
    
    // 辅助函数：安全转换为数字
    const toNumber = (value: number | string | undefined): number => {
      if (typeof value === 'number') return value;
      if (typeof value === 'string') return parseFloat(value) || 0;
      return 0;
    };
    
    // 辅助函数：安全转换为字符串
    const toString = (value: number | string | undefined): string => {
      if (value === undefined || value === null) return '';
      return String(value);
    };
    
    switch (couponType) {
      case 1: // 满减券
        return `满${toString(minAmount)}减${toString(discountAmount)}`;
      case 2: // 折扣券
        const discount = Math.floor(toNumber(discountRate) * 10);
        return `${discount}折券`;
      case 3: // 新人券
        return `新人专享${toString(discountAmount)}元`;
      default:
        return `优惠${toString(discountAmount)}元`;
    }
  },

  /**
   * 获取优惠券类型样式类
   */
  getCouponTypeClass(coupon: UserCoupon | CouponTemplate): string {
    if (!coupon) return '';
    
    switch (coupon.couponType) {
      case 1:
        return 'full-reduction';
      case 2:
        return 'discount';
      case 3:
        return 'newbie';
      default:
        return 'default';
    }
  },

  /**
   * 获取优惠券状态样式类
   */
  getStatusClass(coupon: UserCoupon): string {
    if (this.data.type !== 'user') return '';
    
    switch (coupon.status) {
      case 1:
        return 'available';
      case 2:
        return 'used';
      case 3:
        return 'expired';
      default:
        return '';
    }
  },

  /**
   * 计算剩余天数
   */
  calculateDaysRemaining(expireAt: string): number {
    const expireDate = new Date(expireAt);
    const now = new Date();
    const diffTime = expireDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  },

  /**
   * 格式化日期时间
   */
  formatDateTime(dateTime: string): string {
    const date = new Date(dateTime);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}`;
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
  },

  /**
   * 处理页面分享到朋友圈
   */
  onShareTimeline() {
    const { couponDetail, type } = this.data;
    
    if (type === 'template' && couponDetail) {
      const templateDetail = couponDetail as CouponTemplate;
      return {
        title: `${templateDetail.name} - 限时优惠券`,
        query: `type=template&id=${templateDetail.id}`,
        imageUrl: '/assets/images/share-coupon-detail.png'
      };
    }
    
    return {
      title: '优惠券中心 - 精选优惠',
      query: '',
      imageUrl: '/assets/images/share-coupon-center.png'
    };
  }
});
