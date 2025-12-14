// global-loading.ts
import { storeBindingsBehavior } from "mobx-miniprogram-bindings";
import { uiStore } from "../../store/index";
import { autorun } from "mobx-miniprogram";

Component({
  /**
   * 组件的属性列表
   */
  properties: {},

  /**
   * 组件的初始数据
   */
  data: {
    loading: false,
    loadingText: "加载中...",
  },

  /**
   * 组件的方法列表
   */
  methods: {},

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached(this: any) {
      console.log("[GlobalLoading] attached, uiStore.loading:", uiStore.loading);
      
      // 初始化数据
      this.setData({
        loading: uiStore.loading,
        loadingText: uiStore.loadingText,
      });

      // 使用 autorun 监听 store 变化
      this.disposer = autorun(() => {
        const loading = uiStore.loading;
        const loadingText = uiStore.loadingText;
        console.log("[GlobalLoading] autorun triggered, loading:", loading, "text:", loadingText);
        this.setData({
          loading: loading,
          loadingText: loadingText,
        });
      });
    },

    detached(this: any) {
      // 清理 autorun
      if (this.disposer) {
        this.disposer();
      }
    },
  },

  /**
   * 使用 behaviors 绑定 Store
   */
  behaviors: [storeBindingsBehavior],

  /**
   * Store 绑定配置（保留，但主要使用 autorun）
   */
  storeBindings: {
    ui: {
      store: uiStore,
      fields: ["loading", "loadingText"],
      actions: [],
    },
  },
} as any);

