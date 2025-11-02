import { storeBindingsBehavior, createStoreBindings } from "../../store/index";
import { couponsStore } from "../../store/coupons";
import type { UserCoupon } from "../../services/api/coupons";

Page({
  behaviors: [storeBindingsBehavior],
  
  storeBindings: null as any, // 临时声明，在onLoad中初始化

  /**
   * 页面的初始数据
   */
  data: {
    // 当前选中的标签页索引
    activeTab: 0,
    
    // 标签页配置
    tabs: [
      { label: '可使用', value: 1, key: 'available' },
      { label: '已使用', value: 2, key: 'used' },
      { label: '已过期', value: 3, key: 'expired' }
    ],

    // 各状态下的优惠券数量
    statusCounts: {
      available: 0,
      used: 0,
      expired: 0
    },

    // Tab切换loading状态
    tabLoading: false,

    // 当前筛选的优惠券列表
    filteredCoupons: [] as UserCoupon[],

    // Toast 配置
    toastConfig: {
      visible: false,
      message: '',
      type: 'success' as 'success' | 'error' | 'warning' | 'info'
    },

    // 页面标题映射
    pageTitles: {
      0: '可使用优惠券',
      1: '已使用优惠券',
      2: '已过期优惠券'
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: any) {
    // 创建 store 绑定
    this.storeBindings = createStoreBindings(this, {
      store: couponsStore,
      fields: ['myCoupons', 'summary', 'error'],
      actions: ['fetchMyCoupons', 'fetchSummary']
    });

    // 处理页面参数
    if (options.tab) {
      const tabIndex = parseInt(options.tab);
      if (tabIndex >= 0 && tabIndex < this.data.tabs.length) {
        this.setData({ activeTab: tabIndex });
      }
    }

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
      title: '我的优惠券 - 查看专属优惠',
      path: '/pages/my-coupons/my-coupons'
    };
  },

  /**
   * 初始化数据
   */
  async initData() {
    try {
      // 设置初始loading状态
      this.setData({ tabLoading: true });
      
      // 检查缓存是否过期
      if (couponsStore.isCacheExpired()) {
        // 获取所有优惠券数据和汇总统计（不传status参数，获取所有数据）
        await Promise.all([
          couponsStore.fetchMyCoupons(), // 不传status，获取所有优惠券
          couponsStore.fetchSummary()
        ]);
        
        this.updateFilteredCoupons();
        this.updateStatusCounts();
      } else {
        // 使用缓存数据
        this.updateFilteredCoupons();
        this.updateStatusCounts();
      }
      
      // 清除loading状态
      this.setData({ tabLoading: false });
      
    } catch (error) {
      console.error('初始化数据失败:', error);
      this.setData({ tabLoading: false });
      this.showToast('加载失败，请重试', 'error');
    }
  },

  /**
   * 刷新数据
   */
  async refreshData() {
    try {
      // 设置tab loading状态
      this.setData({ tabLoading: true });
      
      // 刷新所有优惠券数据和汇总统计（不传status参数，获取所有数据）
      await Promise.all([
        couponsStore.fetchMyCoupons(), // 不传status，获取所有优惠券
        couponsStore.fetchSummary()
      ]);
      
      this.updateFilteredCoupons();
      this.updateStatusCounts();
      
      // 清除tab loading状态
      this.setData({ tabLoading: false });
      
    } catch (error) {
      console.error('刷新数据失败:', error);
      this.setData({ tabLoading: false });
    }
  },

  /**
   * 根据状态加载优惠券数据
   * 注意：不再按状态加载，而是使用本地筛选，确保角标数量正确
   */
  async loadCouponsForStatus() {
    try {
      // 如果缓存过期或数据不完整，先加载所有数据
      if (couponsStore.isCacheExpired() || !couponsStore.myCoupons || couponsStore.myCoupons.length === 0) {
        await couponsStore.fetchMyCoupons(); // 不传status，获取所有优惠券
        await couponsStore.fetchSummary();
      }
      
      // 更新筛选后的优惠券列表（使用本地筛选）
      this.updateFilteredCoupons();
      
      // 更新统计数据（使用summary数据，确保角标正确）
      this.updateStatusCounts();
      
    } catch (error) {
      console.error('加载优惠券数据失败:', error);
      throw error;
    }
  },

  /**
   * 处理下拉刷新
   */
  async handleRefresh() {
    try {
      await this.refreshData();
      this.showToast('刷新成功', 'success');
    } catch (error) {
      console.error('下拉刷新失败:', error);
      this.showToast('刷新失败，请重试', 'error');
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  /**
   * 处理标签页切换
   */
  async onTabChange(event: any) {
    const index = parseInt(event.currentTarget.dataset.index);
    const currentTab = this.data.tabs[index];
    
    // 先更新当前标签页索引，立即更新筛选结果
    this.setData({ activeTab: index });
    
    // 立即更新筛选后的优惠券列表（使用已有数据）
    this.updateFilteredCoupons();
    
    // 更新页面标题
    const title = this.data.pageTitles[index as keyof typeof this.data.pageTitles];
    if (title) {
      wx.setNavigationBarTitle({ title });
    }

    // 如果数据不完整，加载数据（不按状态加载，确保角标正确）
    if (currentTab) {
      try {
        // 设置tab内部loading状态
        this.setData({ tabLoading: true });
        
        // 如果缓存过期或数据不完整，先加载所有数据
        if (couponsStore.isCacheExpired() || !couponsStore.myCoupons || couponsStore.myCoupons.length === 0) {
          await Promise.all([
            couponsStore.fetchMyCoupons(), // 不传status，获取所有优惠券
            couponsStore.fetchSummary()
          ]);
        }
        
        // 更新筛选后的优惠券列表
        this.updateFilteredCoupons();
        
        // 更新统计数据（使用summary数据，确保角标正确）
        this.updateStatusCounts();
        
        // 清除tab loading状态
        this.setData({ tabLoading: false });
        
      } catch (error) {
        console.error('切换标签页失败:', error);
        this.setData({ tabLoading: false });
        this.showToast('加载失败，请重试', 'error');
      }
    }
  },

  /**
   * 更新筛选后的优惠券列表
   */
  updateFilteredCoupons() {
    const { activeTab, tabs } = this.data;
    const currentTab = tabs[activeTab];
    const allCoupons = couponsStore.myCoupons || [];
    
    // 首先过滤掉无效的 coupon 对象
    const validCoupons = allCoupons.filter(coupon => coupon && coupon.id);
    
    let filteredCoupons: UserCoupon[] = [];
    
    if (currentTab) {
      filteredCoupons = validCoupons.filter(coupon => coupon.status === currentTab.value);
    } else {
      filteredCoupons = validCoupons;
    }

    // 如果有数据，按到期时间排序（可用的按到期时间升序，其他按使用/过期时间降序）
    if (filteredCoupons.length > 0 && currentTab) {
      filteredCoupons.sort((a, b) => {
        if (currentTab.value === 1) {
          // 可用优惠券：即将过期的排在前面
          return new Date(a.expireAt).getTime() - new Date(b.expireAt).getTime();
        } else {
          // 已使用/已过期：按时间降序
          const timeA = a.usedAt || a.expireAt;
          const timeB = b.usedAt || b.expireAt;
          return new Date(timeB).getTime() - new Date(timeA).getTime();
        }
      });
    }

    // 确保始终是一个数组，并且只包含有效的 coupon
    this.setData({ filteredCoupons: Array.isArray(filteredCoupons) ? filteredCoupons.filter(c => c && c.id) : [] });
  },

  /**
   * 更新各状态下的优惠券数量
   * 优先使用summary数据，确保角标数量准确且常驻
   */
  updateStatusCounts() {
    const summary = couponsStore.summary;
    
    // 优先使用summary数据，确保角标数量准确
    if (summary) {
      const statusCounts = {
        available: summary.availableCount || 0,
        used: summary.usedCount || 0,
        expired: summary.expiredCount || 0
      };
      this.setData({ statusCounts });
    } else {
      // 如果没有summary数据，则从myCoupons中统计
      const allCoupons = couponsStore.myCoupons || [];
      const statusCounts = {
        available: allCoupons.filter(c => c.status === 1).length,
        used: allCoupons.filter(c => c.status === 2).length,
        expired: allCoupons.filter(c => c.status === 3).length
      };
      this.setData({ statusCounts });
    }
  },

  /**
   * 处理优惠券卡片点击（统一处理卡片点击和详情查看）
   */
  onCouponTap(event: any) {
    const { coupon } = event.detail || {};
    
    if (!coupon || !coupon.id) {
      console.error('onCouponTap: coupon is invalid', event);
      this.showToast('优惠券信息错误', 'error');
      return;
    }
    
    // 跳转到优惠券详情页
    wx.navigateTo({
      url: `/pages/coupon-detail/coupon-detail?type=user&id=${coupon.id}`
    });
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
   * 跳转到即将过期的优惠券
   */
  goToExpiringSoon() {
    // 筛选出即将过期的优惠券（7天内）
    const expiringSoonCoupons = (couponsStore.myCoupons || []).filter(coupon => {
      if (coupon.status !== 1) return false;
      const expireTime = new Date(coupon.expireAt).getTime();
      const now = Date.now();
      const remainingDays = Math.ceil((expireTime - now) / (1000 * 60 * 60 * 24));
      return remainingDays <= 7 && remainingDays > 0;
    });

    if (expiringSoonCoupons.length === 0) {
      this.showToast('暂无即将过期的优惠券', 'info');
      return;
    }

    // 可以创建一个专门的即将过期页面，或者在当前页面显示
    wx.showModal({
      title: '即将过期提醒',
      content: `您有${expiringSoonCoupons.length}张优惠券即将过期，请及时使用`,
      confirmText: '查看详情',
      success: (res) => {
        if (res.confirm) {
          // 切换到可使用标签页
          this.setData({ activeTab: 0 });
          this.updateFilteredCoupons();
        }
      }
    });
  },

  /**
   * 获取当前标签页的空状态文案
   */
  getEmptyText() {
    const { activeTab, tabs } = this.data;
    const currentTab = tabs[activeTab];
    
    const emptyTexts: Record<number, string> = {
      1: '您还没有可用的优惠券',
      2: '您还没有使用过优惠券',
      3: '您没有过期的优惠券'
    };
    
    const text = currentTab?.value ? emptyTexts[currentTab.value] : null;
    return text && typeof text === 'string' ? text : '暂无优惠券';
  },

  /**
   * 获取当前标签页的空状态图标
   */
  getEmptyIcon() {
    const { activeTab, tabs } = this.data;
    const currentTab = tabs[activeTab];
    
    const emptyIcons: Record<number, string> = {
      1: 'coupon',      // 可使用：优惠券图标
      2: 'check-circle', // 已使用：勾选图标
      3: 'time'         // 已过期：时间图标
    };
    
    const icon = currentTab?.value ? emptyIcons[currentTab.value] : null;
    return icon && typeof icon === 'string' ? icon : 'coupon';
  },

  /**
   * 获取当前标签页的空状态描述
   */
  getEmptyDescription() {
    const { activeTab, tabs } = this.data;
    const currentTab = tabs[activeTab];
    
    const descriptions: Record<number, string> = {
      1: '快去优惠券中心领取优惠券吧',
      2: '使用优惠券可以享受更多优惠哦',
      3: '优惠券过期后无法使用，请及时使用'
    };
    
    const description = currentTab?.value ? descriptions[currentTab.value] : null;
    return description && typeof description === 'string' ? description : '快去优惠券中心领取吧';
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
    return {
      title: '我的优惠券 - 查看专属优惠',
      query: '',
      imageUrl: '/assets/images/share-my-coupons.png'
    };
  }
});
