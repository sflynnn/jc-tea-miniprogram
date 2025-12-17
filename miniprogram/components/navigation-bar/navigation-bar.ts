Component({
  options: {
    multipleSlots: true, // 在组件定义时的选项中启用多slot支持
  },
  /**
   * 组件的属性列表
   */
  properties: {
    extClass: {
      type: String,
      value: "",
    },
    title: {
      type: String,
      value: "",
    },
    background: {
      type: String,
      value: "",
    },
    color: {
      type: String,
      value: "",
    },
    back: {
      type: Boolean,
      value: true,
    },
    loading: {
      type: Boolean,
      value: false,
    },
    homeButton: {
      type: Boolean,
      value: false,
    },
    animated: {
      // 显示隐藏的时候opacity动画效果
      type: Boolean,
      value: true,
    },
    show: {
      // 显示隐藏导航，隐藏的时候navigation-bar的高度占位还在
      type: Boolean,
      value: true,
      observer: "_showChange",
    },
    // back为true的时候，返回的页面深度
    delta: {
      type: Number,
      value: 1,
    },
    // 是否由外部完全接管返回逻辑；为 true 时不执行 wx.navigateBack，只触发 back 事件
    customBack: {
      type: Boolean,
      value: false,
    },
  },
  /**
   * 组件的初始数据
   */
  data: {
    displayStyle: "",
    placeholderHeight: "",
  },
  lifetimes: {
    attached() {
      const rect = wx.getMenuButtonBoundingClientRect();
      // 使用新的 API 替代已废弃的 wx.getSystemInfo
      const deviceInfo = wx.getDeviceInfo();
      const windowInfo = wx.getWindowInfo();

      const isAndroid = deviceInfo.platform === "android";
      // Android 设备使用 statusBarHeight，iOS 使用 safeArea.top 或 statusBarHeight 的较大值
      const statusBarHeight = windowInfo.statusBarHeight || 0;
      const safeAreaTop = windowInfo.safeArea?.top || 0;
      // 取较大值以确保在所有设备上都能正确显示
      const safeTop = isAndroid ? statusBarHeight : Math.max(safeAreaTop, statusBarHeight);

      this.setData({
        ios: !isAndroid,
        innerPaddingRight: `padding-right: ${windowInfo.windowWidth - rect.left}px`,
        leftWidth: `width: ${windowInfo.windowWidth - rect.left}px`,
        safeAreaTop: `height: calc(var(--height) + ${safeTop}px); padding-top: ${safeTop}px`,
        placeholderHeight: `height: calc(var(--height) + ${safeTop}px);`,
      });
    },
  },
  /**
   * 组件的方法列表
   */
  methods: {
    _showChange(show: boolean) {
      const animated = this.data.animated;
      let displayStyle = "";
      if (animated) {
        displayStyle = `opacity: ${show ? "1" : "0"};transition:opacity 0.5s;`;
      } else {
        displayStyle = `display: ${show ? "" : "none"}`;
      }
      this.setData({
        displayStyle,
      });
    },
    back() {
      const data = this.data;
      // 如果未启用自定义返回，则走默认的导航返回逻辑
      if (!data.customBack && data.delta) {
        wx.navigateBack({
          delta: data.delta,
        });
      }
      // 无论是否自定义返回，都触发 back 事件，便于页面监听
      this.triggerEvent("back", { delta: data.delta }, {});
    },
  },
});
