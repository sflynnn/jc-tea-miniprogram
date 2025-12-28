Component({
  properties: {
    inviteCode: {
      type: String,
      value: "",
    },
    isLoggedIn: {
      type: Boolean,
      value: false,
    },
  },
  data: {},
  methods: {
    onOpenInvitePage() {
      wx.navigateTo({
        url: "/subpackages/user/pages/invite/invite",
      });
    },
    onShareTap() {
      // 触发组件外部处理分享，或内部使用 onShareAppMessage（页面级）
      this.triggerEvent("share");
    },
    onPosterTap() {
      // 触发页面级海报生成功能
      this.triggerEvent("poster");
    },
    onInviteTap() {
      // 触发邀请事件，默认跳转到邀请页
      this.triggerEvent("invite");
      wx.navigateTo({
        url: "/subpackages/user/pages/invite/invite",
      });
    },
    onCopyCode() {
      const code = this.properties.inviteCode;
      if (code) {
        wx.setClipboardData({
          data: code,
          success: () => {
            wx.showToast({
              title: "邀请码已复制",
              icon: "success",
              duration: 1500,
            });
          },
          fail: () => {
            wx.showToast({
              title: "复制失败",
              icon: "none",
            });
          },
        });
      }
    },
  },
});


