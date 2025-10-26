import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { couponsStore } from "../../store/coupons";
import type { CouponTemplate } from "../../services/api/coupons";

Page({
  behaviors: [storeBindingsBehavior],

  /**
   * 页面的初始数据
   */
  data: {
    // 当前选中的标签页
    activeTab: 0,
    
    // 标签页配置
    tabs: [
      { label: '可领取', value: 'available' },
      { label: '全部优惠券', value: 'all' }
    ],

    // 下拉刷新状态
    refreshing: false,

    // Toast 配置
    toastConfig: {
      visible: false,
      message: '',
      type: 'success' as 'success' | 'error' | 'warning' | 'info'
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: couponsStore,
      fields: ['templates', 'loading', 'error'],
      actions: ['fetchTemplates', 'receiveCoupon']
    });

    // 初始化数据
    this.initData();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 每次显示页面时刷新数据
    this.refreshData();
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
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '优惠券中心 - 领取专属优惠',
      path: '/pages/coupon-center/coupon-center'
    };
  },

  /**
   * 初始化数据
   */
  async initData() {
    try {
      // 检查缓存是否过期
      if (couponsStore.isCacheExpired()) {
        await this.fetchTemplates();
      }
    } catch (error) {
      console.error('初始化数据失败:', error);
      this.showToast('加载失败，请重试', 'error');
    }
  },

  /**
   * 刷新数据
   */
  async refreshData() {
    try {
      await this.fetchTemplates();
    } catch (error) {
      console.error('刷新数据失败:', error);
    }
  },

  /**
   * 处理下拉刷新
   */
  async handleRefresh() {
    this.setData({ refreshing: true });
    
    try {
      await this.fetchTemplates();
      this.showToast('刷新成功', 'success');
    } catch (error) {
      console.error('下拉刷新失败:', error);
      this.showToast('刷新失败，请重试', 'error');
    } finally {
      this.setData({ refreshing: false });
      wx.stopPullDownRefresh();
    }
  },

  /**
   * 处理标签页切换
   */
  onTabChange(event: any) {
    const { value } = event.detail;
    this.setData({ activeTab: value });
  },

  /**
   * 处理优惠券领取
   */
  async onCouponReceive(event: any) {
    const { coupon } = event.detail as { coupon: CouponTemplate };
    
    try {
      // 检查登录状态
      if (!this.checkLoginStatus()) {
        return;
      }

      // 显示loading
      wx.showLoading({ title: '领取中...' });

      // 调用领取接口
      const result = await this.receiveCoupon(coupon.id);
      
      wx.hideLoading();
      
      // 显示成功提示
      this.showToast(`成功领取"${coupon.name}"`, 'success');
      
      // 可选：跳转到我的优惠券页面
      setTimeout(() => {
        wx.navigateTo({
          url: '/pages/my-coupons/my-coupons'
        });
      }, 1500);

    } catch (error: any) {
      wx.hideLoading();
      console.error('领取优惠券失败:', error);
      
      // 显示错误提示
      const errorMsg = error.message || '领取失败，请重试';
      this.showToast(errorMsg, 'error');
    }
  },

  /**
   * 处理优惠券卡片点击
   */
  onCouponTap(event: any) {
    const { coupon } = event.detail as { coupon: CouponTemplate };
    
    // 跳转到优惠券详情页
    wx.navigateTo({
      url: `/pages/coupon-detail/coupon-detail?type=template&id=${coupon.id}`
    });
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus(): boolean {
    // 这里应该检查用户是否已登录
    // 可以从 userStore 中获取登录状态
    const userStore = getApp().globalData?.userStore;
    
    if (!userStore?.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录再领取优惠券',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });
      return false;
    }
    
    return true;
  },

  /**
   * 获取当前显示的优惠券列表
   */
  getCurrentCoupons() {
    const { activeTab } = this.data;
    const allTemplates = couponsStore.templates || [];
    
    if (activeTab === 0) {
      // 可领取：过滤出可以领取的优惠券
      return allTemplates.filter(template => 
        template.isPublished === 1 && 
        template.isActive === 1 && 
        template.canIssue === 1
      );
    } else {
      // 全部优惠券
      return allTemplates;
    }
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
   * 跳转到我的优惠券页面
   */
  goToMyCoupons() {
    wx.navigateTo({
      url: '/pages/my-coupons/my-coupons'
    });
  },

  /**
   * 跳转到使用说明页面
   */
  goToHelp() {
    wx.navigateTo({
      url: '/pages/coupon-help/coupon-help'
    });
  },

  /**
   * 处理页面分享
   */
  onShareTimeline() {
    return {
      title: '优惠券中心 - 领取专属优惠',
      query: '',
      imageUrl: '/assets/images/share-coupon-center.png'
    };
  }
});
