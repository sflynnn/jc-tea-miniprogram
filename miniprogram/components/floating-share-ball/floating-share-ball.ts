Component({
  properties: {
    // 初始位置偏移（右下角）
    offsetRight: {
      type: Number,
      value: 20
    },
    offsetBottom: {
      type: Number,
      value: 120
    },
    // 是否显示
    visible: {
      type: Boolean,
      value: true
    },
    // 自定义图标路径
    iconSrc: {
      type: String,
      value: '/assets/images/invite-black.png'
    }
  },

  data: {
    // 拖拽相关
    btnLeft: 0,
    btnTop: 0,
    isDragging: false,
    // 点击状态
    isClicked: false,
    // 节流相关
    lastUpdateTime: 0,
  },

  lifetimes: {
    attached() {
      this.initPosition();
    },

    detached() {
      // 清理定时器等
    }
  },

  methods: {
    // 初始化位置
    initPosition() {
      const systemInfo = wx.getWindowInfo();
      // 将90rpx转换为px (1rpx = 屏幕宽度/750)
      const btnSizePx = (90 * systemInfo.windowWidth) / 750;

      const initialLeft = systemInfo.windowWidth - btnSizePx - this.properties.offsetRight;
      const initialTop = systemInfo.windowHeight - btnSizePx - this.properties.offsetBottom;

      this.setData({
        btnLeft: initialLeft,
        btnTop: initialTop,
      });
    },

    // 触摸开始
    onTouchStart(e: any) {
      const touch = e.touches[0];
      this.setData({
        startX: touch.pageX,
        startY: touch.pageY,
        startLeft: this.data.btnLeft,
        startTop: this.data.btnTop,
        isDragging: true,
      });
    },

    // 触摸移动
    onTouchMove(e: any) {
      if (!this.data.isDragging) return;

      const now = Date.now();
      // 节流：限制更新频率到约60fps (16ms间隔)
      if (now - this.data.lastUpdateTime < 16) return;

      const touch = e.touches[0];
      const currentX = touch.pageX;
      const currentY = touch.pageY;

      const systemInfo = wx.getWindowInfo();
      // 将90rpx转换为px (1rpx = 屏幕宽度/750)
      const btnSizePx = (90 * systemInfo.windowWidth) / 750;
      const btnHalfSize = btnSizePx / 2;

      // 计算新位置
      let newLeft = currentX - btnHalfSize;
      let newTop = currentY - btnHalfSize;

      // 限制按钮不超出屏幕边界
      newLeft = Math.max(0, Math.min(newLeft, systemInfo.windowWidth - btnSizePx));
      newTop = Math.max(0, Math.min(newTop, systemInfo.windowHeight - btnSizePx));

      // 更新位置和时间戳
      this.setData({
        btnLeft: newLeft,
        btnTop: newTop,
        lastUpdateTime: now,
      });
    },

    // 触摸结束
    onTouchEnd(e: any) {
      if (!this.data.isDragging) return;

      // 确保最终位置正确更新
      const touch = e.changedTouches[0];
      const currentX = touch.pageX;
      const currentY = touch.pageY;

      const systemInfo = wx.getWindowInfo();
      // 将90rpx转换为px (1rpx = 屏幕宽度/750)
      const btnSizePx = (90 * systemInfo.windowWidth) / 750;
      const btnHalfSize = btnSizePx / 2;

      let finalLeft = currentX - btnHalfSize;
      let finalTop = currentY - btnHalfSize;

      // 限制按钮不超出屏幕边界
      finalLeft = Math.max(0, Math.min(finalLeft, systemInfo.windowWidth - btnSizePx));
      finalTop = Math.max(0, Math.min(finalTop, systemInfo.windowHeight - btnSizePx));

      this.setData({
        btnLeft: finalLeft,
        btnTop: finalTop,
        isDragging: false,
        lastUpdateTime: 0, // 重置节流时间戳
      });
    },

    // 点击事件
    onTap() {
      if (this.data.isDragging) return; // 如果正在拖动，不触发点击

      // 设置点击状态
      this.setData({
        isClicked: true,
      });

      // 触发自定义事件
      this.triggerEvent('tap', {});

      // 延迟恢复状态
      setTimeout(() => {
        this.setData({
          isClicked: false,
        });
      }, 200);
    },

    // 外部方法：显示组件
    show() {
      this.setData({ visible: true });
    },

    // 外部方法：隐藏组件
    hide() {
      this.setData({ visible: false });
    },

    // 外部方法：设置位置
    setPosition(left: number, top: number) {
      this.setData({
        btnLeft: left,
        btnTop: top,
      });
    }
  }
});
