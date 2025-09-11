// index.ts
import { updateTabBarSelected } from "../../utils/tabbar";
import { StoreUtils } from "../../store/utils";
import { uiStore, appStore, userStore } from "../../store/index";
import { productsApi } from "../../services/api/products";
import { storesApi } from "../../services/api/stores";
import { AuthApi } from "../../services/api/auth";
import type { HotProduct } from "../../services/api/products";
import type { NearbyStore } from "../../services/api/stores";

// 移除重复的接口定义，使用从API文件导入的类型

Page({
  data: {
    // 热卖商品数据
    hotProducts: [] as HotProduct[],
    
    // 自动滚动相关数据
    displayProducts: [] as any[], // 用于显示的商品列表（包含重复项）
    isScrollPaused: false, // 是否暂停滚动
    
    // 附近的店铺数据
    nearbyStores: [] as NearbyStore[],
    
    // 加载状态
    isLoadingProducts: false,
    isLoadingStores: false,
    
    // 登录引导弹窗
    showLoginModal: false,
  },

  onLoad() {
    console.log("Index page onLoad");
    
    // 绑定Store
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: ["user", "isLoggedIn"],
      ui: ["loading", "networkStatus"],
      app: ["systemInfo", "config"],
      actions: {
        ui: ["showToast", "showLoading", "hideLoading"],
      },
    });

    // 设置当前页面
    uiStore.setCurrentPage('/pages/index/index');
    
    // 加载页面数据
    this.loadPageData();
  },

  onReady() {
    console.log("Index page onReady");
    // 页面渲染完成时同步TabBar状态
    // @ts-ignore
    updateTabBarSelected(this, "/pages/index/index");
    
    // 检查是否首次启动
    if (appStore.status.isFirstLaunch) {
      (this as any).showToast("欢迎使用敬昌号茶叶小程序！", "success");
    }
    
    // 延迟启动自动滚动，确保DOM完全渲染
    setTimeout(() => {
      this.startAutoScroll();
    }, 1000);
  },

  onShow() {
    console.log("Index page onShow");
    // 页面显示时同步TabBar状态
    // @ts-ignore
    updateTabBarSelected(this, "/pages/index/index");
    
    // 更新页面状态
    uiStore.setCurrentPage('/pages/index/index');
    
    // 每次切换到首页都查询用户状态
    this.checkUserStatus();
    
    // 重新启动自动滚动
    this.startAutoScroll();
  },

  onHide() {
    // 页面隐藏时停止自动滚动
    this.stopAutoScroll();
  },

  onUnload() {
    // 页面卸载时停止自动滚动
    this.stopAutoScroll();
    // 销毁Store绑定
    (this as any).storeBindings?.storeBindings?.destroy();
  },

  // 功能卡片点击事件
  onBrowseProducts() {
    console.log('浏览商品');
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: '/pages/products/index'
    });
  },

  onBookTeahouse() {
    console.log('预约茶室');
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 活动卡片点击事件
  onNewProducts() {
    console.log('当季新品');
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: '/pages/products/index?category=new'
    });
  },

  onFlashSale() {
    console.log('限时秒杀');
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: '/pages/products/index?category=flash-sale'
    });
  },

  onSpecialOffer() {
    console.log('特价商品');
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: '/pages/products/index?category=special-offer'
    });
  },

  // 商品点击事件
  onProductTap(e: any) {
    const productId = e.currentTarget.dataset.id;
    console.log('商品点击:', productId);
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: `/pages/product-detail/index?id=${productId}`
    });
  },

  // 店铺查看事件
  onViewStore(e: any) {
    const storeId = e.currentTarget.dataset.id;
    console.log('查看店铺:', storeId);
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 会员充值点击事件（仅在已登录时调用）
  onMembershipRecharge() {
    console.log('会员充值 - 已登录用户');
    // 已登录状态下的会员充值功能
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 搜索点击事件
  onSearchTap() {
    console.log('搜索');
    if (!this.checkLoginRequired()) return;
    
    wx.navigateTo({
      url: '/pages/search/index'
    });
  },

  // 通知点击事件
  onNotificationTap() {
    console.log('通知');
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '暂无新通知',
      icon: 'none'
    });
  },

  // 扫码点击事件
  onScanTap() {
    console.log('扫码');
    if (!this.checkLoginRequired()) return;
    
    wx.scanCode({
      success: (res) => {
        console.log('扫码结果:', res);
        wx.showToast({
          title: '扫码成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        console.log('扫码失败:', err);
        wx.showToast({
          title: '扫码失败',
          icon: 'none'
        });
      }
    });
  },

  // 初始化显示商品列表
  initDisplayProducts() {
    const products = this.data.hotProducts;
    // 动态重复商品列表2次以支持无限滚动
    const displayProducts: any[] = [];
    for (let i = 0; i < 2; i++) {
      products.forEach((product, index) => {
        displayProducts.push({
          ...product,
          uniqueId: `${i}-${index}` // 添加唯一标识符
        });
      });
    }
    
    this.setData({
      displayProducts: displayProducts
    });
  },

  // 启动自动滚动
  startAutoScroll() {
    console.log('启动自动滚动');
    this.setData({
      isScrollPaused: false
    });
  },

  // 停止自动滚动
  stopAutoScroll() {
    console.log('停止自动滚动');
    this.setData({
      isScrollPaused: true
    });
  },

  // 处理手动触摸事件
  onProductsTouchStart() {
    // 用户触摸时暂停动画
    this.stopAutoScroll();
  },

  onProductsTouchEnd() {
    // 触摸结束后3秒重新启动动画
    setTimeout(() => {
      this.startAutoScroll();
    }, 3000);
  },

  /**
   * 加载页面数据
   */
  async loadPageData() {
    // 首先检查用户状态
    await this.checkUserStatus();
    
    // 并行加载热卖商品和附近店铺数据
    await Promise.all([
      this.loadHotProducts(),
      this.loadNearbyStores()
    ]);
  },

  /**
   * 检查用户状态
   */
  async checkUserStatus() {
    try {
      // 严格检查登录状态：用户信息存在且token有效
      const hasValidLoginState = userStore.isLoggedIn && 
                                userStore.user && 
                                userStore.accessToken && 
                                userStore.accessToken.trim() !== '';
      
      if (hasValidLoginState) {
        console.log('检查用户登录状态，携带token调用profile接口...');
        
        const response = await AuthApi.getUserProfile();
        
        if (response.success && response.data) {
          // API调用成功，更新用户信息
          console.log('用户状态查询成功，更新用户信息');
          userStore.updateUser(response.data);
        } else {
          // API调用失败，清除登录状态
          console.log('用户状态查询失败，清除登录状态');
          userStore.clearUser();
          wx.showToast({
            title: '登录状态已过期',
            icon: 'none'
          });
        }
      } else {
        console.log('用户未登录或token无效，跳过profile接口调用');
        // 清理不完整的登录状态
        if (userStore.isLoggedIn && !hasValidLoginState) {
          console.log('清理不完整的登录状态');
          userStore.clearUser();
        }
      }
    } catch (error) {
      console.error('检查用户状态失败:', error);
      // 网络错误或其他错误，暂时保持当前状态
      // 只在明确的身份验证错误时才清除用户状态
      if ((error as any)?.message?.includes('登录') || (error as any)?.message?.includes('授权')) {
        console.log('身份验证错误，清除登录状态');
        userStore.clearUser();
      }
    }
  },

  /**
   * 加载热卖商品数据
   */
  async loadHotProducts() {
    try {
      this.setData({ isLoadingProducts: true });
      
      const response = await productsApi.getHotProducts({
        pageSize: 6 // 获取6个热卖商品
      });
      
      if (response.success && response.data) {
        this.setData({
          hotProducts: response.data.products
        });
        
        // 初始化显示商品列表（重复3次以支持无限滚动）
        this.initDisplayProducts();
      }
    } catch (error) {
      console.error('加载热卖商品失败:', error);
      wx.showToast({
        title: '加载商品失败',
        icon: 'none'
      });
    } finally {
      this.setData({ isLoadingProducts: false });
    }
  },

  /**
   * 加载附近店铺数据
   */
  async loadNearbyStores() {
    try {
      this.setData({ isLoadingStores: true });
      
      // 获取用户位置（可选）
      let latitude: number | undefined;
      let longitude: number | undefined;
      
      try {
        const location = await this.getUserLocation();
        latitude = location.latitude;
        longitude = location.longitude;
      } catch (locationError) {
        console.log('获取位置失败，使用默认位置:', locationError);
        // 使用杭州西湖区的默认坐标
        latitude = 30.2741;
        longitude = 120.1551;
      }
      
      const response = await storesApi.getNearbyStores({
        latitude,
        longitude,
        radius: 5000, // 5公里范围
        pageSize: 5
      });
      
      if (response.success && response.data) {
        this.setData({
          nearbyStores: response.data.stores
        });
      }
    } catch (error) {
      console.error('加载附近店铺失败:', error);
      wx.showToast({
        title: '加载店铺失败',
        icon: 'none'
      });
    } finally {
      this.setData({ isLoadingStores: false });
    }
  },

  /**
   * 获取用户位置
   */
  getUserLocation(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02',
        success: (res) => {
          resolve({
            latitude: res.latitude,
            longitude: res.longitude
          });
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  /**
   * 检查登录状态
   */
  checkLoginRequired(): boolean {
    const that = this as any;
    if (!that.isLoggedIn) {
      console.log('用户未登录，显示登录引导');
      this.showLoginGuide();
      return false;
    }
    return true;
  },

  /**
   * 显示登录引导弹窗
   */
  showLoginGuide() {
    this.setData({
      showLoginModal: true
    });
  },

  /**
   * 隐藏登录引导弹窗
   */
  hideLoginGuide() {
    this.setData({
      showLoginModal: false
    });
  },

  /**
   * 处理登录引导弹窗的登录事件
   */
  handleLogin(e: any) {
    console.log('首页收到登录引导组件的登录事件:', e);
    
    // 隐藏弹窗
    this.hideLoginGuide();
    
    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      console.error('登录事件数据格式错误:', e);
      wx.showToast({
        title: '登录数据获取失败',
        icon: 'none'
      });
      return;
    }
    
    // 构造正确的事件对象格式给登录处理方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData
    };
    
    console.log('构造的手机号授权事件:', phoneAuthEvent);
    
    // 处理登录逻辑（复用用户资料页面的逻辑）
    this.processLogin(phoneAuthEvent);
  },

  /**
   * 处理登录逻辑
   */
  async processLogin(e: any) {
    const that = this as any;
    
    if (!e || !e.detail) {
      console.error('手机号授权事件格式错误:', e);
      that.showToast?.('授权数据获取失败', 'error');
      return;
    }

    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      console.log('手机号授权失败:', e.detail.errMsg);
      that.showToast?.('需要手机号授权', 'warning');
      return;
    }

    console.log('手机号授权成功，开始登录流程');
    
    // 显示加载状态
    that.showLoading?.('登录中...');
    
    try {
      // 获取登录凭证
      const loginRes = await new Promise<any>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        });
      });

      if (!loginRes.code) {
        throw new Error('登录凭证获取失败');
      }

      // 打印登录code、手机号加密数据与初始向量
      console.log('获取到微信登录:', loginRes);
      console.log('获取到手机号加密数据 encryptedData:', e.detail?.encryptedData);
      console.log('获取到初始向量 iv:', e.detail?.iv);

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
        throw new Error(response.message || '登录失败');
      }

      const data = response.data;
      
      // 设置用户数据
      userStore.setUser(data.user);
      userStore.setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      that.hideLoading?.();
      wx.showToast({
        title: '登录成功',
        icon: 'success',
        duration: 2000
      });

      console.log('登录成功，用户信息已更新');
      console.log('登录成功，服务器返回的手机号:', data?.user?.phone || '(空)');

    } catch (error: any) {
      console.error('登录失败:', error);
      that.hideLoading?.();
      wx.showToast({
        title: error?.message || '登录失败',
        icon: 'none',
        duration: 2000
      });
    }
  },

});
