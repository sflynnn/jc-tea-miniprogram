// global-toast.ts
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
    toast: {
      visible: false,
      message: "",
      type: "success" as "success" | "error" | "warning" | "info",
      duration: 2000,
    },
  },

  /**
   * 组件的方法列表
   */
  methods: {
    onToastClose() {
      uiStore.hideToast();
    },
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached(this: any) {
      // 初始化数据
      this.setData({
        toast: {
          visible: uiStore.toast.visible,
          message: uiStore.toast.message,
          type: uiStore.toast.type,
          duration: uiStore.toast.duration,
        },
      });

      // 使用 autorun 监听 store 变化
      this.disposer = autorun(() => {
        const toast = uiStore.toast;
        this.setData({
          toast: {
            visible: toast.visible,
            message: toast.message,
            type: toast.type,
            duration: toast.duration,
          },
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
      fields: ["toast"],
      actions: [],
    },
  },
} as any);

