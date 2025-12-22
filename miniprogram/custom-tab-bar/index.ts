// custom-tab-bar/index.ts
// 为了避免在自定义 TabBar 中直接引用 Store 导致编译问题，这里使用 require 动态获取 userStore
Component({
  data: {
    selected: 0,
    list: [] as any[],
    hidden: false,
  },
  lifetimes: {
    attached() {
      // 延迟加载配置，避免 import 抢占时序
      // 使用 require 保持对小程序构建工具的兼容
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { TABBAR_ITEMS } = require("../utils/tabbar-config");
      this.setData({ list: TABBAR_ITEMS }, () => {
        // 列表就绪后，基于真实路由确定选中
        this.setSelected();
      });
    },
  },

  methods: {
    switchTab(e: WechatMiniprogram.TouchEvent) {
      const { path, index } = (e.currentTarget.dataset || {}) as {
        path?: string;
        index?: number;
      };
      if (!path) return;

      // 如果点击的是购物车 tab，先检查登录状态
      if (path === "/pages/cart-list/cart-list") {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const { userStore } = require("../store/index");
          const isLoggedIn = userStore && userStore.isLoggedIn;

          if (!isLoggedIn) {
            // 未登录：优先调用当前页的登录引导弹窗
            const pages = getCurrentPages();
            if (pages && pages.length > 0) {
              const currentPage: any = pages[pages.length - 1];
              if (typeof currentPage.showLoginGuide === "function") {
                // 传递登录成功后跳转到购物车的回调
                currentPage.showLoginGuide(() => {
                  wx.switchTab({
                    url: "/pages/cart-list/cart-list",
                  });
                });
              } else {
                // 若当前页未实现登录引导，则退化为全局 toast 提示
                try {
                  // eslint-disable-next-line @typescript-eslint/no-var-requires
                  const { uiStore } = require("../store/index");
                  uiStore.showToast("请先登录后再查看购物车", "info");
                } catch (e) {
                  /* ignore */
                }
              }
            }
            // 阻止跳转到购物车列表
            return;
          }
        } catch (err) {
          // 静默处理错误
        }
      }

      try {
        wx.vibrateShort({ type: "light" });
      } catch (_) {}

      const tabIndex = typeof index === "number" ? index : Number(index as any);
      if (!Number.isNaN(tabIndex)) {
        this.setData({ selected: tabIndex });
      }
      wx.switchTab({
        url: path,
        success: () => {
          // 切换成功后再次确认状态
          setTimeout(() => {
            this.setSelected();
          }, 100);
        },
      });
    },
    setSelected() {
      const pages = getCurrentPages();
      if (!pages.length) return;
      const current = pages[pages.length - 1];
      const currentPath = `/${current.route}`;
      const index = (this.data.list || []).findIndex((it: any) => it.pagePath === currentPath);
      if (index !== -1) {
        // 无论是否与当前 selected 相同，都更新一次，确保状态同步
        this.setData({ selected: index });
      }
    },
  },
  pageLifetimes: {
    show() {
      this.setSelected();
    },
  },
});
