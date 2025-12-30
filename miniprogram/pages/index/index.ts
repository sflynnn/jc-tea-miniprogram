// index.ts
import { updateTabBarSelected } from "../../utils/tabbar";
import { StoreUtils } from "../../store/utils";
import { uiStore, appStore, userStore } from "../../store/index";
import { couponsStore } from "../../store/coupons";
// import { resourcesApi } from "../../services/api/resources"; // Removed as requested
import { AuthApi } from "../../services/api/auth";
import { homeApi } from "../../services/api/home";
import { productsApi } from "../../services/api/products";
import { announcementsApi } from "../../services/api/announcements";
import type { Announcement } from "../../services/api/announcements";
import type { Product, HomeData } from "../../services/api/products";
import type { NearbyStore } from "../../services/api/stores";
import type { StaticResource } from "../../services/api/resources"; // Keep Type if needed
import type { HomeSection, HomeSectionItem } from "../../services/api/home";
import { TENCENT_MAP_CONFIG } from "../../config/api";

// 移除重复的接口定义，使用从API文件导入的类型

// 首页商品展示类型（兼容 Product API 和 Section Item）
interface DisplayProduct {
  id: number;
  name: string;
  subtitle?: string;
  teaTypeDisplay?: string;
  image: string;
  primaryImage?: string;
  minPrice?: number;
  maxPrice?: number;
  isHot?: boolean;
  isNew?: boolean;
  isOnSale?: boolean;
  uniqueId?: string; // 用于列表渲染的唯一标识
}

Page({
  data: {
    // 首页数据
    homeSections: [] as HomeSection[],
    homeData: null as HomeData | null,

    // 热卖商品数据（统一使用 DisplayProduct 类型）
    hotProducts: [] as DisplayProduct[],

    // 新品推荐
    newProducts: [] as DisplayProduct[],

    // 推荐商品（轮播）
    featuredProducts: [] as DisplayProduct[],

    // 自动滚动相关数据
    displayProducts: [] as DisplayProduct[], // 用于显示的商品列表（包含重复项）
    isScrollPaused: false, // 是否暂停滚动

    // 附近的店铺数据
    nearbyStores: [] as NearbyStore[],

    // 静态资源数据
    // resourceCategories: [] as ResourceCategory[], // Removed
    homeBanners: [] as StaticResource[], // 首页轮播图
    pageBackgrounds: {} as { [key: string]: StaticResource }, // 页面背景图
    productImageResources: [] as StaticResource[], // 商品图片资源
    storeImageResources: [] as StaticResource[], // 店铺图片资源

    // 图片资源映射
    resourceImages: {
      headerBg: "",
      browseProductsBg: "/assets/images/browse-products-bg.png",
      bookTeahouseBg: "/assets/images/book-teahouse-bg.png",
      activityNewBg: "",
      activityFlashBg: "",
      activitySpecialBg: "",
    } as { [key: string]: string },

    // 企业文化内容
    cultureText: "",
    cultureKeywords: [] as string[],

    // 产品轮播卡片数据
    productCarouselItems: [] as HomeSectionItem[],

    // 加载状态
    isLoadingProducts: false,
    isLoadingResources: false,

    // 登录引导弹窗
    showLoginModal: false,

    // 登录成功后需要执行的回调函数
    pendingActionAfterLogin: null as (() => void) | null,

    // 消息提醒气泡显示状态
    showMessageBubble: false,

    // 消息自动隐藏定时器
    messageHideTimer: null as ReturnType<typeof setTimeout> | null,

    // 公告相关状态
    hasUnreadAnnouncement: false, // 是否有未读公告
    unreadAnnouncementCount: 0, // 未读公告数量
    latestAnnouncement: null as Announcement | null, // 最新公告（用于气泡显示）

    // 导航栏相关
    statusBarHeight: 0,
    navBarTop: 48, // 通知图标顶部位置（默认48，onLoad时会计算精确值）
    notificationOpacity: 1, // 通知图标透明度（随滚动渐隐）

    // 商品滚动控制
    scrollLeft: 0, // scroll-view 的滚动位置
    scrollWithAnimation: false, // 是否使用动画滚动
    // 邀请码（扫码或链接带入）
    inviteCode: "" as string,
  },

  onLoad(options?: AnyObject) {
    // 处理启动参数（邀请码等）
    this.handlePageOptions(options);

    // 获取胶囊按钮位置信息，计算通知图标对齐位置
    this.initNavBarPosition();
    // 绑定Store
    // createPageStoreBindings 返回 { storeBindings: { destroy() { ... } } }
    // 这里直接保存内部 storeBindings，方便页面在 onUnload 时调用 destroy()
    (this as any).storeBindings = StoreUtils.createPageStoreBindings(this, {
      user: ["user", "isLoggedIn"],
      ui: ["loading", "networkStatus"],
      app: ["systemInfo", "config"],
      actions: {
        ui: ["showToast", "showLoading", "hideLoading"],
      },
    }).storeBindings;

    // 设置当前页面
    uiStore.setCurrentPage("/pages/index/index");

    // 首次进入页面不再主动请求位置信息，避免打断用户体验

    // 加载页面数据
    this.loadPageData();
  },

  onReady() {
    // 页面渲染完成时同步TabBar状态
    // @ts-ignore
    updateTabBarSelected(this, "/pages/index/index");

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
    uiStore.setCurrentPage("/pages/index/index");

    // 每次切换到首页都查询用户状态
    this.checkUserStatus();

    // 重新启动自动滚动
    this.startAutoScroll();

    // 清除之前的定时器
    if (this.data.messageHideTimer) {
      clearTimeout(this.data.messageHideTimer);
      this.setData({ messageHideTimer: null });
    }

    // 每次进入首页时刷新公告状态
    this.loadAnnouncementStatus();
  },

  onHide() {
    // 页面隐藏时停止自动滚动
    this.stopAutoScroll();

    // 清除恢复滚动定时器
    if ((this as any)._resumeTimer) {
      clearTimeout((this as any)._resumeTimer);
      (this as any)._resumeTimer = null;
    }

    // 清除消息自动隐藏定时器
    if (this.data.messageHideTimer) {
      clearTimeout(this.data.messageHideTimer);
      this.setData({ messageHideTimer: null });
    }
  },

  onUnload() {
    // 页面卸载时停止自动滚动
    this.stopAutoScroll();

    // 清除恢复滚动定时器
    if ((this as any)._resumeTimer) {
      clearTimeout((this as any)._resumeTimer);
      (this as any)._resumeTimer = null;
    }

    // 清除消息自动隐藏定时器
    if (this.data.messageHideTimer) {
      clearTimeout(this.data.messageHideTimer);
      this.setData({ messageHideTimer: null });
    }

    // 销毁Store绑定
    (this as any).storeBindings?.destroy();
  },

  // 功能卡片点击事件
  onBrowseProducts() {
    // 使用 switchTab 跳转到商城页面（tabBar 页面）
    wx.switchTab({
      url: "/pages/products-list/products-list",
      fail: () => {
        uiStore.showToast("页面跳转失败", "error");
      },
    });
  },

  onBookTeahouse() {
    // 功能暂未开放，改为显示中性提示，避免触发权限或登录流程
    uiStore.showToast("敬请期待", "info");
  },

  // 活动卡片点击事件（保留向后兼容）
  onNewProducts() {
    wx.navigateTo({
      url: "/pages/products-list/products-list?isNew=1",
    });
  },

  onFlashSale() {
    wx.navigateTo({
      url: "/pages/products-list/products-list?ordering=-sale_count",
    });
  },

  onSpecialOffer() {
    wx.navigateTo({
      url: "/pages/products-list/products-list?isFeatured=1",
    });
  },

  // 产品轮播卡片点击事件（根据 linkUrl 跳转）
  onProductCarouselItemTap(e: any) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.productCarouselItems[index];

    if (!item || !item.linkUrl) {
      uiStore.showToast("链接不存在", "error");
      return;
    }

    // 处理 linkUrl，支持相对路径和绝对路径
    let url = item.linkUrl;

    // 如果 linkUrl 以 / 开头，说明是相对路径，直接使用
    // 如果包含 http:// 或 https://，说明是外部链接，需要特殊处理
    if (url.startsWith("http://") || url.startsWith("https://")) {
      // 外部链接，可以打开 web-view 或复制链接
      uiStore.showToast("外部链接暂不支持", "info");
      return;
    }

    // 相对路径，使用 navigateTo 跳转
    // 如果 linkUrl 已经包含查询参数，直接使用
    wx.navigateTo({
      url: url,
      fail: () => {
        uiStore.showToast("页面跳转失败", "error");
      },
    });
  },

  // 商品点击事件
  onProductTap(e: any) {
    const productId = e.currentTarget.dataset.id;

    wx.navigateTo({
      url: `/subpackages/product/pages/product-detail/product-detail?id=${productId}`,
    });
  },

  // 查看更多商品
  onViewMoreProducts() {
    wx.navigateTo({
      url: "/pages/products-list/products-list",
    });
  },

  // 店铺查看事件
  onViewStore(_e: any) {
    // 店铺查看功能暂未开放，显示中性提示
    uiStore.showToast("敬请期待", "info");
  },

  // 未登录时点击登录
  onLoginTap() {
    this.showLoginGuide();
  },

  // 已登录时点击充值
  onRechargeTap() {
    wx.navigateTo({
      url: "/subpackages/user/pages/recharge/recharge",
      fail: () => {
        uiStore.showToast("页面跳转失败", "error");
      },
    });
  },

  // 会员充值卡片点击事件（统一处理登录和未登录状态）
  onMembershipCardTap() {
    const that = this as any;
    // 优先使用 store 中的实时状态
    const isLoggedIn = userStore.isLoggedIn || that.data.isLoggedIn;

    if (isLoggedIn) {
      // 已登录，直接跳转到充值页面
      wx.navigateTo({
        url: "/subpackages/user/pages/recharge/recharge",
        fail: () => {
          uiStore.showToast("页面跳转失败", "error");
        },
      });
    } else {
      // 未登录，显示登录引导
      this.showLoginGuide(() => {
        // 登录成功后跳转到充值页面
        wx.navigateTo({
          url: "/subpackages/user/pages/recharge/recharge",
          fail: () => {
            uiStore.showToast("页面跳转失败", "error");
          },
        });
      });
    }
  },

  // 会员充值点击事件（仅在已登录时调用）
  onMembershipRecharge() {
    // 检查登录状态，登录成功后跳转到充值页面
    if (
      !this.checkLoginRequired(() => {
        wx.navigateTo({
          url: "/subpackages/user/pages/recharge/recharge",
        });
      })
    )
      return;
  },

  // 搜索点击事件
  onSearchTap() {
    wx.navigateTo({
      url: "/subpackages/product/pages/product-search/product-search",
    });
  },

  // 跳转到个人中心
  navigateToProfile() {
    wx.switchTab({
      url: "/pages/userProfile/userProfile",
    });
  },

  // 通知点击事件 - 展开/收起气泡显示最新公告
  onNotificationTap() {
    // 清除自动隐藏定时器
    if (this.data.messageHideTimer) {
      clearTimeout(this.data.messageHideTimer);
      this.setData({ messageHideTimer: null });
    }

    // 切换气泡显示状态
    const newState = !this.data.showMessageBubble;
    this.setData({ showMessageBubble: newState });

    // 如果展开气泡且有最新公告，设置自动隐藏定时器
    if (newState && this.data.latestAnnouncement) {
      const timer = setTimeout(() => {
        this.setData({
          showMessageBubble: false,
          messageHideTimer: null,
        });
      }, 10000); // 10秒后自动隐藏
      this.setData({ messageHideTimer: timer });

      // 标记最新公告为已读
      this.markAnnouncementAsRead(this.data.latestAnnouncement.id);
    }
  },

  // 标记公告为已读
  async markAnnouncementAsRead(id: number) {
    try {
      await announcementsApi.markAsRead(id);
      // 刷新未读状态
      this.loadAnnouncementStatus();
    } catch (error) {
      // 静默失败
    }
  },

  // 点击遮罩层收起气泡
  onOverlayTap() {
    if (this.data.messageHideTimer) {
      clearTimeout(this.data.messageHideTimer);
      this.setData({ messageHideTimer: null });
    }
    this.setData({ showMessageBubble: false });
  },

  // 查看全部公告
  onViewAllAnnouncements() {
    // 先收起气泡
    this.setData({ showMessageBubble: false });
    // 跳转到公告列表
    wx.navigateTo({
      url: "/subpackages/user/pages/announcements/announcements",
    });
  },

  // 扫码点击事件
  onScanTap() {
    if (
      !this.checkLoginRequired(() => {
        wx.scanCode({
          success: () => {
            uiStore.showToast("扫码成功", "success");
          },
          fail: () => {
            uiStore.showToast("扫码失败", "error");
          },
        });
      })
    )
      return;
  },

  // 初始化显示商品列表
  initDisplayProducts() {
    const products = this.data.hotProducts;
    if (products.length === 0) return;

    // 动态重复商品列表3次以支持无限滚动（更多重复确保更流畅）
    const displayProducts: any[] = [];
    const repeatCount = Math.max(3, Math.ceil(12 / products.length)); // 至少重复3次，确保有足够的商品

    for (let i = 0; i < repeatCount; i++) {
      products.forEach((product, index) => {
        displayProducts.push({
          ...product,
          uniqueId: `${i}-${index}`, // 添加唯一标识符
        });
      });
    }

    this.setData({
      displayProducts: displayProducts,
      scrollLeft: 0,
    });

    // 计算单组商品的宽度（用于无缝循环）
    // 每个商品 220rpx + 32rpx 间距 = 252rpx，加上左右 padding 40rpx
    const itemWidth = 252; // rpx
    const singleGroupWidth = products.length * itemWidth;
    (this as any)._singleGroupWidth = singleGroupWidth;
    (this as any)._totalProducts = products.length;
  },

  // 启动自动滚动
  startAutoScroll() {
    // 如果没有商品，不启动滚动
    if (this.data.displayProducts.length === 0) return;

    // 清除之前的定时器
    this.stopAutoScroll();

    // 标记自动滚动已启动
    (this as any)._isAutoScrolling = true;

    // 使用 setInterval 实现平滑滚动
    const scrollSpeed = 1; // 每次滚动的像素数（调整此值改变速度）
    const scrollInterval = 30; // 滚动间隔（毫秒）

    (this as any)._scrollTimer = setInterval(() => {
      if ((this as any)._isScrollPaused) return;

      const currentScrollLeft = (this as any)._currentScrollLeft || 0;
      const newScrollLeft = currentScrollLeft + scrollSpeed;

      // 获取单组商品的宽度（rpx 转 px，假设屏幕宽度 375px = 750rpx）
      const systemInfo = wx.getWindowInfo();
      const ratio = systemInfo.windowWidth / 750;
      const singleGroupWidth = ((this as any)._singleGroupWidth || 0) * ratio;

      // 当滚动超过一组商品宽度时，无缝重置到开头
      if (singleGroupWidth > 0 && newScrollLeft >= singleGroupWidth) {
        // 直接重置位置（不使用动画，避免跳动）
        (this as any)._currentScrollLeft = 0;
        this.setData({
          scrollWithAnimation: false,
          scrollLeft: 0,
        });
        // 下一帧恢复动画
        setTimeout(() => {
          this.setData({ scrollWithAnimation: true });
        }, 16);
      } else {
        (this as any)._currentScrollLeft = newScrollLeft;
        this.setData({
          scrollWithAnimation: false,
          scrollLeft: newScrollLeft,
        });
      }
    }, scrollInterval);
  },

  // 停止自动滚动
  stopAutoScroll() {
    if ((this as any)._scrollTimer) {
      clearInterval((this as any)._scrollTimer);
      (this as any)._scrollTimer = null;
    }
    (this as any)._isAutoScrolling = false;
  },

  // 处理 scroll-view 滚动事件
  onProductsScroll(e: any) {
    // 记录当前滚动位置
    (this as any)._currentScrollLeft = e.detail.scrollLeft;
  },

  // 处理手动触摸事件
  onProductsTouchStart() {
    // 用户触摸时暂停自动滚动
    (this as any)._isScrollPaused = true;

    // 清除恢复定时器
    if ((this as any)._resumeTimer) {
      clearTimeout((this as any)._resumeTimer);
      (this as any)._resumeTimer = null;
    }
  },

  onProductsTouchEnd() {
    // 触摸结束后延迟恢复自动滚动
    (this as any)._resumeTimer = setTimeout(() => {
      (this as any)._isScrollPaused = false;
      (this as any)._resumeTimer = null;
    }, 2000); // 2秒后恢复
  },

  /**
   * 处理页面启动参数
   */
  handlePageOptions(options?: AnyObject) {
    console.log("handlePageOptions called, initial options:", options);

    // 优先使用传入的 options（在多数场景下 onLoad 会提供）
    let parsedOptions: AnyObject | undefined = options && Object.keys(options).length ? options : undefined;

    // 如果 options 为空，尝试使用同步接口获取启动/进入参数（真机扫码常出现 onLoad options 为空）
    if (!parsedOptions) {
      try {
        const enter = (wx.getEnterOptionsSync && wx.getEnterOptionsSync()) || (wx.getLaunchOptionsSync && wx.getLaunchOptionsSync && wx.getLaunchOptionsSync());
        console.log("enterOptionsSync:", enter);
        if (enter) {
          // getEnterOptionsSync 返回 { path, query, scene, shareTicket, referrerInfo }
          if (enter.query && Object.keys(enter.query).length) {
            parsedOptions = enter.query as AnyObject;
          } else if (enter.scene) {
            parsedOptions = { scene: String(enter.scene) };
          }
        }
      } catch (err) {
        console.warn("获取 enter/launch options 同步接口失败:", err);
      }
    }

    console.log("最终解析到的 options:", parsedOptions);
    if (!parsedOptions) return;

    // 解析 scene（如果 scene 中携带了参数，例如通过短 scene 承载的 query）
    const parseSceneParams = (sceneStr: string) => {
      const decoded = decodeURIComponent(sceneStr || "");
      const params: AnyObject = {};
      // 支持常见的 key=val&k2=v2 格式
      decoded.split("&").forEach((pair) => {
        const idx = pair.indexOf("=");
        if (idx > -1) {
          const k = pair.slice(0, idx);
          const v = pair.slice(idx + 1);
          if (k) params[k] = v;
        }
      });
      return params;
    };

    // 处理邀请码：优先从 parsedOptions.inviteCode，若无则尝试从 scene 解析
    let inviteCode = parsedOptions.inviteCode || "";
    if (!inviteCode && parsedOptions.scene) {
      const sceneParams = parseSceneParams(String(parsedOptions.scene));
      // 支持多种 key：ic（小程序码）、inviteCode、code、invite
      inviteCode = sceneParams.ic || sceneParams.inviteCode || sceneParams.code || sceneParams.invite || "";
    }

    if (inviteCode) {
      console.log("页面收到邀请码:", inviteCode);
      // 存储邀请码到本地缓存
      wx.setStorageSync("inviteCode", inviteCode);
      // 将邀请码显示在首页
      this.setData({ inviteCode });

      // 如果用户未登录，显示邀请提示
      if (!userStore.isLoggedIn) {
        uiStore.showToast(`欢迎通过邀请码 ${inviteCode} 进入！注册即可获得奖励`, "info");
      } else {
        // 已登录用户通过邀请码进入的处理（可扩展）
        console.log("已登录用户通过邀请码进入:", inviteCode);
      }
    }
  },

  /**
   * 加载页面数据
   */
  async loadPageData() {
    // 显示全局 loading（统一控制，不让单个请求显示loading）
    uiStore.showLoading("加载中...");

    try {
      // 首先检查用户状态（禁用请求级别的loading）
      await this.checkUserStatus();

      // 加载首页配置内容 (使用新的 HomeAPI)
      // 热销商品数据已从 product_carousel section 中获取，不再单独调用接口
      await this.loadHomePageContent();

      // 加载公告未读状态（禁用请求级别的loading）
      await this.loadAnnouncementStatus();
    } finally {
      // 隐藏全局 loading
      uiStore.hideLoading();
    }
  },

  /**
   * 加载热卖商品数据（备用方法，已改为从 section 获取）
   * 使用 hot_sales 接口获取热销商品列表
   */
  async loadHotProducts() {
    try {
      this.setData({ isLoadingProducts: true });

      // 直接调用 hot_sales 接口获取热销商品
      const response = await productsApi.getHotSales(20); // 获取20个热销商品

      if (response.success && response.data) {
        // 处理商品数据，映射为 DisplayProduct 类型
        const hotProducts: DisplayProduct[] = response.data.map((product: Product) => {
          // 处理图片URL
          let image = "";
          if (product.primaryImage) {
            image = this.getFullResourceUrl(product.primaryImage);
          }

          // 构造 DisplayProduct 对象
          const displayProduct: DisplayProduct = {
            id: product.id,
            name: product.name,
            subtitle: product.subtitle,
            teaTypeDisplay: product.teaTypeDisplay,
            image: image || "/assets/images/default-product.png",
            primaryImage: product.primaryImage || undefined,
            minPrice: product.minPrice,
            maxPrice: product.maxPrice,
            isHot: product.isFeatured === 1,
            isNew: product.isNew === 1,
            isOnSale: false,
          };

          return displayProduct;
        });

        this.setData({ hotProducts });

        // 初始化显示商品列表（热销商品）
        this.initDisplayProducts();
      }
    } catch (error) {
      uiStore.showToast("加载商品失败", "error");
    } finally {
      this.setData({ isLoadingProducts: false });
    }
  },

  /**
   * 加载首页内容数据 (新接口, 替代 ResourcesAPI)
   */
  async loadHomePageContent() {
    try {
      // this.setData({ isLoadingResources: true }); // Reuse existing loading state variable if suitable

      // 首次加载时跳过缓存，确保显示 loading
      const response = await homeApi.getHomePageData(undefined, {
        skipCache: true,
      });

      if (response.success && response.data) {
        const sections = response.data.sections;
        this.setData({ homeSections: sections });

        // 处理各个区块，映射到页面所需的数据结构
        sections.forEach((section) => {
          switch (section.sectionType) {
            case "banner":
              // 映射到 headerBg (取第一张图)
              if (section.items && section.items.length > 0 && !this.data.resourceImages.headerBg) {
                const firstBanner = section.items[0];
                if (firstBanner.imageUrl) {
                  this.setData({
                    "resourceImages.headerBg": this.getFullResourceUrl(firstBanner.imageUrl),
                  });
                }
              }
              // 注意：featuredProducts 由 loadHotProducts 处理，这里不再覆盖，除非需要
              break;

            case "quick_links":
              // 保存快捷链接卡片数据（活动板块）
              if (section.items && section.items.length > 0) {
                // 处理图片URL，添加完整路径
                const processedItems = section.items.map((item) => ({
                  ...item,
                  imageUrl: item.imageUrl ? this.getFullResourceUrl(item.imageUrl) : "",
                }));

                this.setData({ productCarouselItems: processedItems });

                // 同时映射到背景图（保持向后兼容）
                section.items.forEach((item) => {
                  const imageUrl = item.imageUrl ? this.getFullResourceUrl(item.imageUrl) : "";

                  if (!imageUrl) return;
                  // 活动板块映射 (Quick Links 作为活动板块)
                  // 映射规则: "当季新品" -> activityNewBg, "限时秒杀" -> activityFlashBg, "特价商品" -> activitySpecialBg
                  if (item.title?.includes("新品")) {
                    this.setData({ "resourceImages.activityNewBg": imageUrl });
                  } else if (item.title?.includes("秒杀")) {
                    this.setData({ "resourceImages.activityFlashBg": imageUrl });
                  } else if (item.title?.includes("特价")) {
                    this.setData({ "resourceImages.activitySpecialBg": imageUrl });
                  }
                });
              }
              break;

            case "product_carousel":
              // 商品轮播（热销商品）
              if (section.items && section.items.length > 0) {
                // 将 section items 映射为 DisplayProduct 类型
                const hotProducts: DisplayProduct[] = section.items.map((item) => {
                  // 处理图片URL - 优先使用 imageUrl，其次 primaryImage
                  const imageUrl = item.imageUrl || (item as any).primaryImage || "";
                  const image = imageUrl
                    ? this.getFullResourceUrl(imageUrl)
                    : "/assets/images/default-product.png";

                  // 构造 DisplayProduct 对象
                  const displayProduct: DisplayProduct = {
                    // 使用 linkId 作为商品ID（如果 itemType 是 product）
                    id: (item.itemType === "product" ? item.linkId : item.id) || 0,
                    // 商品名称：优先 title，其次 name
                    name: item.title || (item as any).name || "",
                    // 副标题
                    subtitle: item.subtitle,
                    // 茶叶类型
                    teaTypeDisplay: (item as any).teaTypeDisplay,
                    // 图片
                    image: image,
                    primaryImage: imageUrl,
                    // 价格相关（从 extraData 或根节点获取）
                    minPrice: (item as any).minPrice || item.extraData?.minPrice,
                    maxPrice: (item as any).maxPrice || item.extraData?.maxPrice,
                    // 标签映射
                    isHot: (item as any).isFeatured === 1 || item.extraData?.isFeatured === 1,
                    isNew: (item as any).isNew === 1 || item.extraData?.isNew === 1,
                    isOnSale: false, // 暂不支持
                  };

                  return displayProduct;
                });

                this.setData({ hotProducts });

                // 初始化显示商品列表（用于滚动展示）
                this.initDisplayProducts();
              }
              break;
            case "text_module":
              // 文字模块 (企业文化)
              if (section.items && section.items.length > 0) {
                this.setData({
                  cultureText: section.items[0].content || "",
                  cultureKeywords: section.config?.keywords || [],
                });
              }
              break;

            case "shop_list":
              // 附近店铺
              const stores = this.mapItemsToStores(section.items);
              this.setData({ nearbyStores: stores });
              break;
          }
        });
      }
    } catch (error) {
      // Silent fail for resources/layout data might be better than error toast
    } finally {
      this.setData({ isLoadingResources: false });
    }
  },

  /**
   * 将首页内容项映射为店铺结构
   * 根据新的数据结构进行映射
   */
  mapItemsToStores(items: HomeSectionItem[]): NearbyStore[] {
    return items.map((item) => {
      // 新的数据结构：字段直接在根节点，不再依赖 extraData
      const itemData = item as any;

      // 店铺名称：优先 title → name
      const name = item.title || itemData.name || "";

      // 地址：优先使用短地址 address，或使用 fullAddress
      const address = itemData.address || itemData.fullAddress || item.subtitle || "";

      // 营业时间：直接从 businessHours 获取
      const hours = itemData.businessHours || "";

      // 电话
      const phone = itemData.phone || "";

      // 描述
      const description = itemData.description || item.content || "";

      // 图片：优先 imageUrl → images[0]
      const imageUrl = item.imageUrl || (itemData.images && itemData.images[0]) || "";

      // 位置信息
      const latitude = itemData.latitude || 0;
      const longitude = itemData.longitude || 0;

      // 营业状态：isOpen 为 1 表示营业中
      const isOpen = itemData.isOpen === 1;

      return {
        id: item.linkId ? String(item.linkId) : String(item.id),
        name,
        address,
        hours,
        phone,
        image: imageUrl ? this.getFullResourceUrl(imageUrl) : "",
        description,
        latitude,
        longitude,
        distance: 0, // 距离需要根据用户位置计算，暂设为0
        rating: itemData.rating || 5.0,
        reviewCount: itemData.reviewCount || 0,
        services: itemData.services || [],
        isOpen,
        businessStatus: isOpen ? "open" : "closed",
      } as NearbyStore;
    });
  },

  /**
   * 检查用户状态
   */
  async checkUserStatus() {
    try {
      // 严格检查登录状态：用户信息存在且token有效
      const hasValidLoginState =
        userStore.isLoggedIn &&
        userStore.user &&
        userStore.accessToken &&
        userStore.accessToken.trim() !== "";

      if (hasValidLoginState) {
        const response = await AuthApi.getUserProfile();

        if (response.success && response.data) {
          // API调用成功，更新用户信息
          userStore.updateUser(response.data);
        } else {
          // API调用失败，清除登录状态（提示由 request.ts 统一处理）
          userStore.clearUser();
        }
      } else {
        // 清理不完整的登录状态
        if (userStore.isLoggedIn && !hasValidLoginState) {
          userStore.clearUser();
        }
      }
    } catch (error) {
      // 网络错误或其他错误，暂时保持当前状态
      // 只在明确的身份验证错误时才清除用户状态（提示由 request.ts 统一处理）
      if ((error as any)?.message?.includes("登录") || (error as any)?.message?.includes("授权")) {
        userStore.clearUser();
      }
    }
  },

  // Removed loadResourceCategories as requested
  // Removed loadHomeResources as requested

  /**
   * 加载公告未读状态
   * 用于首页铃铛图标显示摇晃动画
   */
  async loadAnnouncementStatus() {
    try {
      // 获取公告列表（包含未读状态和最新公告）
      const response = await announcementsApi.getList();

      if (response.success && response.data) {
        const { list, hasUnread, unreadCount } = response.data;

        // 获取最新公告用于气泡显示
        const latestAnnouncement = list && list.length > 0 ? list[0] : null;

        this.setData({
          hasUnreadAnnouncement: hasUnread,
          unreadAnnouncementCount: unreadCount,
          latestAnnouncement: latestAnnouncement,
        });
      }
    } catch (error) {
      // 静默失败，不影响页面正常使用
    }
  },

  /**
   * 检查并获取位置信息
   * 如果用户已同意位置权限，则获取位置信息并存储到缓存
   */
  async checkAndGetLocation() {
    try {
      // 检查位置权限状态
      const hasPermission = await appStore.checkPermission("location");

      if (hasPermission) {
        // 用户已同意，获取位置信息
        await this.getAndCacheLocation();
      } else {
        // 用户未同意，尝试请求权限
        const granted = await appStore.requestPermission("location");
        if (granted) {
          // 用户同意后，获取位置信息
          await this.getAndCacheLocation();
        }
      }
    } catch (error) {
      // 静默失败，不影响页面正常使用
    }
  },

  /**
   * 获取用户位置并存储到缓存
   */
  async getAndCacheLocation() {
    try {
      const location = await this.getUserLocation();

      // 获取城市信息
      const cityInfo = await this.getCityByLocation(location.latitude, location.longitude);

      // 存储位置信息到缓存
      const locationData = {
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: Date.now(), // 记录获取时间
        city: cityInfo?.city || "", // 城市名称
        province: cityInfo?.province || "", // 省份名称
        district: cityInfo?.district || "", // 区县名称
      };

      wx.setStorageSync("userLocation", locationData);
    } catch (error: any) {
      // 如果获取失败，可能是用户拒绝了授权或定位服务未开启
      // 静默处理，不影响页面正常使用
    }
  },

  /**
   * 从缓存中获取位置信息
   * @returns 位置信息，如果不存在则返回 null
   */
  getCachedLocation(): {
    latitude: number;
    longitude: number;
    timestamp: number;
    city?: string;
    province?: string;
    district?: string;
  } | null {
    try {
      const locationData = wx.getStorageSync("userLocation");
      if (locationData && locationData.latitude && locationData.longitude) {
        return locationData;
      }
      return null;
    } catch (error) {
      return null;
    }
  },

  /**
   * 根据经纬度获取城市信息（逆地理编码）
   * 使用腾讯位置服务API
   */
  async getCityByLocation(
    latitude: number,
    longitude: number
  ): Promise<{
    province: string;
    city: string;
    district: string;
  } | null> {
    return new Promise((resolve) => {
      // 使用腾讯位置服务逆地理编码API
      // 注意：需要在小程序管理后台配置腾讯位置服务的key
      wx.request({
        url: TENCENT_MAP_CONFIG.GEOCODER_URL,
        method: "GET",
        data: {
          location: `${latitude},${longitude}`,
          key: TENCENT_MAP_CONFIG.KEY,
          get_poi: 0, // 不返回周边POI
        },
        success: (res: any) => {
          if (res.statusCode === 200 && res.data && res.data.status === 0) {
            const result = res.data.result;
            const addressComponent = result.address_component;
            resolve({
              province: addressComponent.province || "",
              city: addressComponent.city || "",
              district: addressComponent.district || "",
            });
          } else {
            resolve(null);
          }
        },
        fail: () => {
          resolve(null);
        },
      });
    });
  },

  /**
   * 获取当前城市（从缓存或实时获取）
   */
  async getCurrentCity(): Promise<string> {
    try {
      // 先从缓存读取
      const cachedLocation = this.getCachedLocation();
      if (cachedLocation && cachedLocation.city) {
        return cachedLocation.city;
      }

      // 如果缓存中没有城市信息，尝试获取位置并解析城市
      const hasPermission = await appStore.checkPermission("location");
      if (hasPermission) {
        try {
          const location = await this.getUserLocation();
          const cityInfo = await this.getCityByLocation(location.latitude, location.longitude);
          if (cityInfo && cityInfo.city) {
            // 更新缓存
            const locationData = {
              ...cachedLocation,
              latitude: location.latitude,
              longitude: location.longitude,
              city: cityInfo.city,
              province: cityInfo.province,
              district: cityInfo.district,
              timestamp: Date.now(),
            };
            wx.setStorageSync("userLocation", locationData);
            return cityInfo.city;
          }
        } catch {
          // 静默处理错误
        }
      }

      return "";
    } catch (error) {
      return "";
    }
  },

  /**
   * 获取用户位置
   */
  getUserLocation(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: "gcj02",
        success: (res) => {
          resolve({
            latitude: res.latitude,
            longitude: res.longitude,
          });
        },
        fail: (error) => {
          reject(error);
        },
      });
    });
  },

  /**
   * 检查登录状态
   */
  checkLoginRequired(pendingAction?: () => void): boolean {
    const that = this as any;
    // 优先使用 store 中的实时状态，如果没有则回退到页面 data
    const isLoggedIn = userStore.isLoggedIn || that.data.isLoggedIn;

    if (!isLoggedIn) {
      this.showLoginGuide(pendingAction);
      return false;
    }
    return true;
  },

  /**
   * 显示登录引导弹窗
   * @param pendingAction 登录成功后需要执行的回调函数
   */
  showLoginGuide(pendingAction?: () => void) {
    // 保存待执行的操作
    if (pendingAction) {
      this.setData({
        pendingActionAfterLogin: pendingAction,
      });
    }

    // 隐藏自定义 TabBar，避免弹窗被挡住
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: true });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: true,
    });
  },

  /**
   * 隐藏登录引导弹窗
   */
  hideLoginGuide() {
    // 恢复显示自定义 TabBar
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: false });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: false,
    });
  },

  /**
   * 处理登录引导弹窗的登录事件
   */
  handleLogin(e: any) {
    // 隐藏弹窗
    this.hideLoginGuide();

    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      uiStore.showToast("登录数据获取失败", "error");
      return;
    }

    // 构造正确的事件对象格式给登录处理方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData,
    };

    // 处理登录逻辑（复用用户资料页面的逻辑）
    this.processLogin(phoneAuthEvent);
  },

  /**
   * 获取完整的资源URL
   */
  getFullResourceUrl(fileUrl: string): string {
    if (!fileUrl) return "";
    if (fileUrl.startsWith("http")) {
      return fileUrl;
    }
    // 从配置中获取基础URL，去掉API前缀
    const config = require("../../config/api.js").getCurrentApiConfig();
    return config.BASE_URL + fileUrl;
  },

  // Removed processResourceMapping as it depended on ResourceCategory structure

  /**
   * 商品图片加载错误处理
   */
  onProductImageError(e: any) {
    const index = e.currentTarget.dataset.index;

    // 使用默认图片
    const displayProducts = [...this.data.displayProducts];
    if (displayProducts[index]) {
      displayProducts[index].image = "/assets/images/default-product.png"; // 默认商品图片
      this.setData({
        displayProducts: displayProducts,
      });
    }
  },

  // Removed updateProductImages as it depended on StaticResource array from ResourcesAPI
  // The hot products logic now relies on Product objects having 'image' property or defaults

  /**
   * 店铺图片加载错误处理
   */
  onStoreImageError(e: any) {
    const storeId = e.currentTarget.dataset.id;

    // 使用默认图片
    const nearbyStores = [...this.data.nearbyStores];
    const storeIndex = nearbyStores.findIndex((store) => store.id === storeId);

    if (storeIndex !== -1) {
      nearbyStores[storeIndex].image = "/assets/images/default-store.png"; // 默认店铺图片
      this.setData({
        nearbyStores: nearbyStores,
      });
    }
  },

  // Removed updateStoreImages as it depended on StaticResource array from ResourcesAPI

  /**
   * 初始化导航栏位置
   * 获取胶囊按钮位置，计算通知图标的对齐位置
   */
  initNavBarPosition() {
    try {
      // 获取系统信息
      const systemInfo = wx.getWindowInfo();
      const statusBarHeight = systemInfo.statusBarHeight || 20;

      // 获取胶囊按钮位置
      const menuButtonInfo = wx.getMenuButtonBoundingClientRect();

      // 计算通知图标顶部位置，使其与胶囊按钮垂直居中对齐
      // 胶囊按钮的垂直中心位置 - 通知图标高度的一半(32rpx ≈ 16px)
      const iconHeight = 32; // 通知图标高度 64rpx / 2
      const navBarTop = menuButtonInfo.top + (menuButtonInfo.height - iconHeight) / 2;

      this.setData({
        statusBarHeight,
        navBarTop,
      });
    } catch (error) {
      // 降级处理：使用默认值
      this.setData({
        statusBarHeight: 20,
        navBarTop: 48,
      });
    }
  },

  /**
   * 页面滚动事件处理
   * 根据滚动位置计算通知图标透明度
   */
  onPageScroll(e: any) {
    // 获取滚动位置
    const scrollTop = e.detail?.scrollTop || 0;

    // 定义渐隐的滚动范围（0-100px内完成渐隐）
    const fadeStartY = 10; // 开始渐隐的位置（留出缓冲区）
    const fadeEndY = 100; // 完全隐藏的位置

    // 计算透明度
    let opacity = 1;
    if (scrollTop > fadeStartY) {
      opacity = Math.max(0, 1 - (scrollTop - fadeStartY) / (fadeEndY - fadeStartY));
    }

    // 滚动到顶部附近时，确保完全显示
    if (scrollTop < fadeStartY) {
      opacity = 1;
    }

    // 只有透明度变化较大时才更新，避免频繁setData
    const currentOpacity = this.data.notificationOpacity;
    if (
      Math.abs(opacity - currentOpacity) > 0.05 ||
      (opacity === 0 && currentOpacity !== 0) ||
      (opacity === 1 && currentOpacity !== 1)
    ) {
      this.setData({
        notificationOpacity: opacity,
      });
    }
  },

  /**
   * 滚动到顶部事件处理
   * 确保通知图标完全显示
   */
  onScrollToTop() {
    if (this.data.notificationOpacity !== 1) {
      this.setData({
        notificationOpacity: 1,
      });
    }
  },

  /**
   * 处理登录逻辑
   */
  async processLogin(e: any) {
    const that = this as any;

    if (!e || !e.detail) {
      that.showToast?.("授权数据获取失败", "error");
      return;
    }

    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      that.showToast?.("需要手机号授权", "warning");
      return;
    }

    // 显示加载状态（使用全局 loading）
    uiStore.showLoading("登录中...");

    try {
      // 获取登录凭证
      const loginRes = await new Promise<any>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject,
        });
      });

      if (!loginRes.code) {
        throw new Error("登录凭证获取失败");
      }

      // 获取邀请码（如果存在）
      const inviteCode = wx.getStorageSync("inviteCode") || undefined;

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
        inviteCode: inviteCode,
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || "登录失败");
      }

      const data = response.data;

      // 设置用户数据
      userStore.setUser(data.user as any);
      userStore.setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      uiStore.showToast("登录成功", "success");

      // 如果是通过邀请码进入且为新用户，显示邀请奖励提示
      if (inviteCode && data.isNewUser) {
        setTimeout(() => {
          uiStore.showToast("恭喜获得邀请奖励！", "success");
        }, 1000);
      }

      // 登录成功后清除邀请码（避免重复使用）
      if (inviteCode) {
        wx.removeStorageSync("inviteCode");
      }

      // 登录成功后刷新页面数据
      this.loadPageData();

      // 登录成功后获取优惠券数量
      couponsStore.fetchSummary({ skipCache: true }).catch(() => {
        // 静默处理错误
      });

      // 执行登录前保存的操作
      if (
        this.data.pendingActionAfterLogin &&
        typeof this.data.pendingActionAfterLogin === "function"
      ) {
        const action = this.data.pendingActionAfterLogin;
        // 清空保存的操作
        this.setData({ pendingActionAfterLogin: null });
        // 延迟执行，确保登录成功提示显示后再执行
        setTimeout(() => {
          try {
            action();
          } catch (error) {
            console.error("执行登录后操作失败:", error);
          }
        }, 500);
      } else if (
        this.data.pendingActionAfterLogin &&
        typeof this.data.pendingActionAfterLogin !== "function"
      ) {
        // 如果 pendingActionAfterLogin 不是函数，清除它并记录警告
        console.warn(
          "pendingActionAfterLogin 不是函数，已清除:",
          this.data.pendingActionAfterLogin
        );
        this.setData({ pendingActionAfterLogin: null });
      }
    } catch (error: any) {
      uiStore.showToast(error?.message || "登录失败", "error");
    } finally {
      // 确保在所有情况下都隐藏加载状态（使用全局 loading）
      uiStore.hideLoading();
    }
  },
});
