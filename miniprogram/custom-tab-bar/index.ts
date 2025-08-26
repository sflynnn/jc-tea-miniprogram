// custom-tab-bar/index.ts
Component({
  data: {
    selected: 0,
    list: [] as any[],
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

      try {
        wx.vibrateShort({ type: "light" });
      } catch (_) {}

      const tabIndex = typeof index === "number" ? index : Number(index as any);
      if (!Number.isNaN(tabIndex)) {
        this.setData({ selected: tabIndex });
      }
      wx.switchTab({ url: path });
    },
    setSelected() {
      const pages = getCurrentPages();
      if (!pages.length) return;
      const current = pages[pages.length - 1];
      const currentPath = `/${current.route}`;
      const index = (this.data.list || []).findIndex(
        (it: any) => it.pagePath === currentPath
      );
      if (index !== -1 && index !== this.data.selected) {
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
