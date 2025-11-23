// index.ts
import { updateTabBarSelected } from "../../utils/tabbar";
import { StoreUtils } from "../../store/utils";
import { uiStore, appStore, userStore, productsStore } from "../../store/index";
import { storesApi } from "../../services/api/stores";
import { resourcesApi } from "../../services/api/resources";
import { AuthApi } from "../../services/api/auth";
import type { Product, HomeData } from "../../services/api/products";
import type { NearbyStore } from "../../services/api/stores";
import type { ResourceCategory, StaticResource } from "../../services/api/resources";

// 移除重复的接口定义，使用从API文件导入的类型

Page({
  data: {
    // 首页数据
    homeData: null as HomeData | null,
    
    // 热卖商品数据
    hotProducts: [] as Product[],
    
    // 新品推荐
    newProducts: [] as Product[],
    
    // 推荐商品（轮播）
    featuredProducts: [] as Product[],
    
    // 自动滚动相关数据
    displayProducts: [] as any[], // 用于显示的商品列表（包含重复项）
    isScrollPaused: false, // 是否暂停滚动
    
    // 附近的店铺数据
    nearbyStores: [] as NearbyStore[],
    
    // 静态资源数据
    resourceCategories: [] as ResourceCategory[],
    homeBanners: [] as StaticResource[], // 首页轮播图
    pageBackgrounds: {} as { [key: string]: StaticResource }, // 页面背景图
    productImageResources: [] as StaticResource[], // 商品图片资源
    storeImageResources: [] as StaticResource[], // 店铺图片资源
    
    // 图片资源映射
    resourceImages: {
      headerBg: '',
      browseProductsBg: '',
      bookTeahouseBg: '',
      activityNewBg: '',
      activityFlashBg: '',
      activitySpecialBg: ''
    } as { [key: string]: string },
    
    // 加载状态
    isLoadingProducts: false,
    isLoadingStores: false,
    isLoadingResources: false,
    
    // 登录引导弹窗
    showLoginModal: false,
  },

  onLoad() {
    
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
    wx.navigateTo({
      url: '/pages/products-list/products-list'
    });
  },

  onBookTeahouse() {
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 活动卡片点击事件
  onNewProducts() {
    wx.navigateTo({
      url: '/pages/products-list/products-list?isNew=1'
    });
  },

  onFlashSale() {
    wx.navigateTo({
      url: '/pages/products-list/products-list?ordering=-sale_count'
    });
  },

  onSpecialOffer() {
    wx.navigateTo({
      url: '/pages/products-list/products-list?isFeatured=1'
    });
  },

  // 商品点击事件
  onProductTap(e: any) {
    const productId = e.currentTarget.dataset.id;
    
    wx.navigateTo({
      url: `/pages/product-detail/product-detail?id=${productId}`
    });
  },
  
  // 查看更多商品
  onViewMoreProducts() {
    wx.navigateTo({
      url: '/pages/products-list/products-list'
    });
  },

  // 店铺查看事件
  onViewStore(e: any) {
    const storeId = e.currentTarget.dataset.id;
    // 即使已登录，目前也只是提示功能开发中，但先做登录检查是好的实践
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  },

  // 会员充值点击事件（仅在已登录时调用）
  onMembershipRecharge() {
    // 检查登录状态
    if (!this.checkLoginRequired()) return;

    // 跳转到充值页面
    wx.navigateTo({
      url: '/pages/recharge/recharge'
    });
  },

  // 搜索点击事件
  onSearchTap() {
    wx.navigateTo({
      url: '/pages/product-search/product-search'
    });
  },

  // 通知点击事件
  onNotificationTap() {
    if (!this.checkLoginRequired()) return;
    
    wx.showToast({
      title: '暂无新通知',
      icon: 'none'
    });
  },

  // 扫码点击事件
  onScanTap() {
    //console.log('扫码');
    if (!this.checkLoginRequired()) return;
    
    wx.scanCode({
      success: (res) => {
        //console.log('扫码结果:', res);
        wx.showToast({
          title: '扫码成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        //console.log('扫码失败:', err);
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
    
    // 调试：打印第一个商品的价格信息
    if (displayProducts.length > 0) {
      console.log('首页商品价格调试:', {
        name: displayProducts[0].name,
        minPrice: displayProducts[0].minPrice,
        maxPrice: displayProducts[0].maxPrice,
        hasMinPrice: displayProducts[0].minPrice !== undefined,
        hasMaxPrice: displayProducts[0].maxPrice !== undefined
      });
    }
    
    this.setData({
      displayProducts: displayProducts
    });
  },

  // 启动自动滚动
  startAutoScroll() {
    //console.log('启动自动滚动');
    this.setData({
      isScrollPaused: false
    });
  },

  // 停止自动滚动
  stopAutoScroll() {
    //console.log('停止自动滚动');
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
    
    // 并行加载热卖商品、附近店铺、资源分类和首页资源数据
    await Promise.all([
      this.loadHotProducts(),
      this.loadNearbyStores(),
      this.loadResourceCategories(),
      this.loadHomeResources()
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
        //console.log('检查用户登录状态，携带token调用profile接口...');
        
        const response = await AuthApi.getUserProfile();
        
        if (response.success && response.data) {
          // API调用成功，更新用户信息
          //console.log('用户状态查询成功，更新用户信息');
          userStore.updateUser(response.data);
        } else {
          // API调用失败，清除登录状态
          //console.log('用户状态查询失败，清除登录状态');
          userStore.clearUser();
          wx.showToast({
            title: '登录状态已过期',
            icon: 'none'
          });
        }
      } else {
        //console.log('用户未登录或token无效，跳过profile接口调用');
        // 清理不完整的登录状态
        if (userStore.isLoggedIn && !hasValidLoginState) {
          //console.log('清理不完整的登录状态');
          userStore.clearUser();
        }
      }
    } catch (error) {
      console.error('检查用户状态失败:', error);
      // 网络错误或其他错误，暂时保持当前状态
      // 只在明确的身份验证错误时才清除用户状态
      if ((error as any)?.message?.includes('登录') || (error as any)?.message?.includes('授权')) {
        //console.log('身份验证错误，清除登录状态');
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
      
      // 使用新的首页数据API
      const homeData = await productsStore.fetchHomeData(true);
      
      if (homeData) {
        this.setData({
          homeData: homeData,
          hotProducts: homeData.hotProducts || [],
          newProducts: homeData.newProducts || [],
          featuredProducts: homeData.banners || [],
        });
        
        // 初始化显示商品列表（热销商品）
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
        //console.log('获取位置失败，使用默认位置:', locationError);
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
        
        // 如果店铺图片资源已经加载，更新店铺图片
        if (this.data.storeImageResources.length > 0) {
          this.updateStoreImages(this.data.storeImageResources);
        }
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
   * 加载静态资源分类数据
   */
  async loadResourceCategories() {
    try {
      //console.log('开始加载静态资源分类数据...');
      this.setData({ isLoadingResources: true });
      
      const response = await resourcesApi.getResourceCategories();
      
      //console.log('资源分类API响应:', response);
      
      if (response.success && response.data) {
        //console.log('资源分类数据:', response.data);
        this.setData({
          resourceCategories: response.data.list
        });
        
        // 处理资源映射
        this.processResourceMapping(response.data.list);
        
        wx.showToast({
          title: `加载了 ${response.data.list.length} 个资源分类`,
          icon: 'success',
          duration: 2000
        });
      } else {
        console.error('资源分类API调用失败:', response.message);
        wx.showToast({
          title: response.message || '加载资源分类失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载静态资源分类失败:', error);
      wx.showToast({
        title: '加载资源分类失败',
        icon: 'none'
      });
    } finally {
      this.setData({ isLoadingResources: false });
    }
  },

  /**
   * 加载首页相关资源（轮播图、背景等）
   * 注意：现在统一使用 getResourceCategories 接口获取所有资源
   */
  async loadHomeResources() {
    try {
      //console.log('开始加载首页资源...');
      
      // 使用统一的资源分类接口
      const response = await resourcesApi.getResourceCategories();
      
      if (!response.success || !response.data || !response.data.list) {
        throw new Error('获取资源分类失败');
      }
      
      const categories = response.data.list;
      //console.log('资源分类数据:', categories);
      
      const resourceImages = { ...this.data.resourceImages };
      let loadedCount = 0;
      
      // 遍历所有分类，提取需要的资源
      categories.forEach(category => {
        category.groups.forEach(group => {
          // 处理轮播图 (carousel, group 1)
          if (category.code === 'carousel' && group.groupNumber === 1) {
            if (group.resources && group.resources.length > 0) {
              const processedBanners = group.resources.map(resource => ({
                ...resource,
                fileUrl: this.getFullResourceUrl(resource.fileUrl)
              }));
              this.setData({ homeBanners: processedBanners });
              loadedCount++;
              //console.log('首页轮播图数据:', processedBanners);
            }
          }
          
          // 处理背景图 (background, group 1)
          if (category.code === 'background' && group.groupNumber === 1) {
            if (group.resources && group.resources.length > 0) {
              this.setData({
                pageBackgrounds: {
                  ...this.data.pageBackgrounds,
                  home: group.resources[0]
                }
              });
              loadedCount++;
              //console.log('首页背景图数据:', group.resources[0]);
            }
          }
          
          // 处理活动背景图 (activity, group 1)
          if (category.code === 'activity' && group.groupNumber === 1) {
            if (group.resources && group.resources.length > 0) {
              group.resources.forEach((resource) => {
                const fullUrl = this.getFullResourceUrl(resource.fileUrl);
                if (resource.name.includes('new')) resourceImages.activityNewBg = fullUrl;
                if (resource.name.includes('flash')) resourceImages.activityFlashBg = fullUrl;
                if (resource.name.includes('special')) resourceImages.activitySpecialBg = fullUrl;
              });
              loadedCount++;
            }
          }
        });
      });
      
      // 更新资源图片
      this.setData({ resourceImages });

      if (loadedCount > 0) {
        wx.showToast({
          title: `加载了 ${loadedCount} 类资源`,
          icon: 'success',
          duration: 1500
        });
      }
      
    } catch (error) {
      console.error('加载首页资源失败:', error);
      wx.showToast({
        title: '加载页面资源失败',
        icon: 'none'
      });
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
    // 优先使用 store 中的实时状态，如果没有则回退到页面 data
    const isLoggedIn = userStore.isLoggedIn || that.data.isLoggedIn;
    
    //console.log('检查登录状态:', { store: userStore.isLoggedIn, data: that.data.isLoggedIn, final: isLoggedIn });
    
    if (!isLoggedIn) {
      //console.log('用户未登录，显示登录引导');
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
    //console.log('首页收到登录引导组件的登录事件:', e);
    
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
    
    //console.log('构造的手机号授权事件:', phoneAuthEvent);
    
    // 处理登录逻辑（复用用户资料页面的逻辑）
    this.processLogin(phoneAuthEvent);
  },


  /**
   * 获取完整的资源URL
   */
  getFullResourceUrl(fileUrl: string): string {
    if (fileUrl.startsWith('http')) {
      return fileUrl;
    }
    // 从配置中获取基础URL，去掉API前缀
    const config = require('../../config/api.js').getCurrentApiConfig();
    return config.BASE_URL + fileUrl;
  },

  /**
   * 处理资源映射，将API返回的资源映射到页面元素
   */
  processResourceMapping(categories: ResourceCategory[]) {
    //console.log('开始处理资源映射...', categories);
    
    const resourceImages = { ...this.data.resourceImages };
    
    categories.forEach(category => {
      //console.log(`处理分类: ${category.code} - ${category.name}`);
      
      category.groups.forEach(group => {
        //console.log(`  处理组: ${group.groupNumber} - ${group.name}`);
        
        if (category.code === 'home' && group.groupNumber === 4) {
          // 首页背景图
          const headerBgResource = group.resources.find(r => r.name.includes('header-bg'));
          if (headerBgResource) {
            resourceImages.headerBg = this.getFullResourceUrl(headerBgResource.fileUrl);
            //console.log('更新首页背景:', resourceImages.headerBg);
          }
        }
        
        if (category.code === 'home' && group.groupNumber === 1) {
          // 首页装饰图
          const decorateResources = group.resources;
          decorateResources.forEach((resource, index) => {
            const fullUrl = this.getFullResourceUrl(resource.fileUrl);
            if (index === 0) resourceImages.browseProductsBg = fullUrl;
            if (index === 1) resourceImages.bookTeahouseBg = fullUrl;
            //console.log(`更新装饰图${index + 1}:`, fullUrl);
          });
        }
        
        if (category.code === 'carousel' && group.groupNumber === 1) {
          // 轮播图资源
          const carouselResources = group.resources;
          
          // 同时更新 homeBanners 数据，处理完整URL
          const processedBanners = carouselResources.map(resource => ({
            ...resource,
            fileUrl: this.getFullResourceUrl(resource.fileUrl)
          }));
          
          this.setData({
            homeBanners: processedBanners
          });
        }
        
        if (category.code === 'activity' && group.groupNumber === 1) {
            // 活动背景图
            const activityResources = group.resources;
            activityResources.forEach((resource, index) => {
                const fullUrl = this.getFullResourceUrl(resource.fileUrl);
                if (resource.name.includes('new')) resourceImages.activityNewBg = fullUrl;
                if (resource.name.includes('flash')) resourceImages.activityFlashBg = fullUrl;
                if (resource.name.includes('special')) resourceImages.activitySpecialBg = fullUrl;
            });
        }
        
        if (category.code === 'home' && group.groupNumber === 2) {
          // 商品图片资源 - 保存资源用于后续更新商品图片
          const productResources = group.resources;
          //console.log('找到商品图片资源:', productResources);
          
          // 将商品资源保存到数据中
          this.setData({
            productImageResources: productResources
          });
          
          // 如果热卖商品已经加载，立即更新图片
          if (this.data.hotProducts.length > 0) {
            this.updateProductImages(productResources);
          }
        }
        
        if (category.code === 'home' && group.groupNumber === 3) {
          // 店铺图片资源 - 保存资源用于后续更新店铺图片
          const storeResources = group.resources;
          //console.log('找到店铺图片资源:', storeResources);
          
          // 将店铺资源保存到数据中
          this.setData({
            storeImageResources: storeResources
          });
          
          // 如果附近店铺已经加载，立即更新图片
          if (this.data.nearbyStores.length > 0) {
            this.updateStoreImages(storeResources);
          }
        }
      });
    });
    
    // 更新图片资源映射
    //console.log('最终资源映射:', resourceImages);
    this.setData({
      resourceImages: resourceImages
    });
  },

  /**
   * 商品图片加载错误处理
   */
  onProductImageError(e: any) {
    const index = e.currentTarget.dataset.index;
    //console.log(`商品图片加载失败，索引: ${index}`);
    
    // 使用默认图片
    const displayProducts = [...this.data.displayProducts];
    if (displayProducts[index]) {
      displayProducts[index].image = '/assets/images/default-product.png'; // 默认商品图片
      this.setData({
        displayProducts: displayProducts
      });
    }
  },

  /**
   * 更新商品图片资源
   */
  updateProductImages(productResources: StaticResource[]) {
    //console.log('开始更新商品图片...', productResources);
    
    // 获取当前的热卖商品数据
    const hotProducts = this.data.hotProducts;
    if (hotProducts.length === 0) {
      //console.log('热卖商品数据为空，跳过图片更新');
      return;
    }
    
    // 更新商品图片
    const updatedProducts = hotProducts.map((product, index) => {
      const resourceIndex = index % productResources.length; // 循环使用资源
      const resource = productResources[resourceIndex];
      
      if (resource) {
        const updatedProduct = {
          ...product,
          image: this.getFullResourceUrl(resource.fileUrl)
        };
        //console.log(`更新商品${index + 1}图片:`, updatedProduct.image);
        return updatedProduct;
      }
      return product;
    });
    
    // 更新数据
    this.setData({
      hotProducts: updatedProducts
    });
    
    // 重新初始化显示商品列表
    this.initDisplayProducts();
    
    //console.log('商品图片更新完成');
  },

  /**
   * 店铺图片加载错误处理
   */
  onStoreImageError(e: any) {
    const storeId = e.currentTarget.dataset.id;
    //console.log(`店铺图片加载失败，店铺ID: ${storeId}`);
    
    // 使用默认图片
    const nearbyStores = [...this.data.nearbyStores];
    const storeIndex = nearbyStores.findIndex(store => store.id === storeId);
    
    if (storeIndex !== -1) {
      nearbyStores[storeIndex].image = '/assets/images/default-store.png'; // 默认店铺图片
      this.setData({
        nearbyStores: nearbyStores
      });
    }
  },

  /**
   * 更新店铺图片资源
   */
  updateStoreImages(storeResources: StaticResource[]) {
    //console.log('开始更新店铺图片...', storeResources);
    
    // 获取当前的附近店铺数据
    const nearbyStores = this.data.nearbyStores;
    if (nearbyStores.length === 0) {
      //console.log('附近店铺数据为空，跳过图片更新');
      return;
    }
    
    // 找到店铺图片资源
    const storeImageResource = storeResources.find(resource => 
      resource.name.includes('store-image') || resource.name.includes('store')
    );
    
    if (!storeImageResource) {
      //console.log('未找到店铺图片资源');
      return;
    }
    
    // 更新所有店铺的图片
    const updatedStores = nearbyStores.map((store, index) => {
      const updatedStore = {
        ...store,
        image: this.getFullResourceUrl(storeImageResource.fileUrl)
      };
      //console.log(`更新店铺${index + 1}图片:`, updatedStore.image);
      return updatedStore;
    });
    
    // 更新数据
    this.setData({
      nearbyStores: updatedStores
    });
    
    //console.log('店铺图片更新完成');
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
      //console.log('手机号授权失败:', e.detail.errMsg);
      that.showToast?.('需要手机号授权', 'warning');
      return;
    }

    //console.log('手机号授权成功，开始登录流程');
    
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
      //console.log('获取到微信登录:', loginRes);
      //console.log('获取到手机号加密数据 encryptedData:', e.detail?.encryptedData);
      //console.log('获取到初始向量 iv:', e.detail?.iv);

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
      userStore.setUser(data.user as any);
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

      // 登录成功后刷新页面数据
      this.loadPageData();

      //console.log('登录成功，用户信息已更新');
      //console.log('登录成功，服务器返回的手机号:', data?.user?.phone || '(空)');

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
