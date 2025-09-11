Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 用户信息
    user: {
      type: Object,
      value: null
    },
    // 登录状态
    isLoggedIn: {
      type: Boolean,
      value: false
    },
    // 卡片展开状态
    isExpanded: {
      type: Boolean,
      value: false
    },
    // 会员折扣文本
    memberDiscountText: {
      type: String,
      value: '9.5'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {

  },

  /**
   * 组件的方法列表
   */
  methods: {
    // 会员卡点击事件
    onCardTap() {
      console.log('会员卡组件：点击卡片，切换展开状态');
      this.triggerEvent('cardtap', { 
        isExpanded: !this.properties.isExpanded 
      });
    },

    // 登录提示
    onLoginPrompt() {
      console.log('会员卡组件：触发登录提示');
      this.triggerEvent('loginprompt');
    }
  }
});
