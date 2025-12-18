Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 用户信息
    user: {
      type: Object,
      value: {},
    },
    // 登录状态
    isLoggedIn: {
      type: Boolean,
      value: false,
    },
    // 卡片展开状态
    isExpanded: {
      type: Boolean,
      value: false,
    },
    // 会员折扣文本
    memberDiscountText: {
      type: String,
      value: "9.5",
    },
  },

  /**
   * 组件的初始数据
   */
  data: {
    // VIP等级映射表 (样式类名)
    tierMap: {
      银卡: "silver",
      金卡: "gold",
      白金: "platinum",
      钻石: "diamond",
    },
    // 等级列表 - 保持顺序用于swiper
    levelList: ["银卡", "金卡", "白金", "钻石"],
    // 当前显示的等级标识 (silver, gold, etc.)
    currentTier: "silver",
    // 当前用户等级名称
    currentLevel: "银卡",
    // 当前卡片索引（用于swiper定位）
    currentCardIndex: 0,
    // 卡片号码显示
    silverCardNumber: "点击登录查看",
    goldCardNumber: "点击登录查看",
    platinumCardNumber: "点击登录查看",
    diamondCardNumber: "点击登录查看",
    // 丰富的数据展示
    nickname: "尊贵会员",
    formattedBalance: "¥0.00",
    formattedPoints: "0",
  },

  /**
   * 组件的生命周期
   */
  lifetimes: {
    attached() {
      // 延迟执行确保属性已经设置
      setTimeout(() => {
        this.updateCurrentLevel();
      }, 50);
    },
    ready() {
      // ready时再次检查，确保swiper组件已完全初始化
      setTimeout(() => {
        this.updateCurrentLevel();
      }, 100);
    },
  },

  /**
   * 监听属性变化
   */
  observers: {
    "user.**": function () {
      this.updateCurrentLevel();
    },
    isLoggedIn: function () {
      this.updateCurrentLevel();
    },
  },

  /**
   * 组件的方法列表
   */
  methods: {
    // 会员卡点击事件
    onCardTap() {
      const isExpanded = this.properties.isExpanded as boolean;
      this.triggerEvent("cardtap", {
        isExpanded: !isExpanded,
      });
    },

    // 登录提示
    onLoginPrompt() {
      this.triggerEvent("loginprompt");
    },

    // 获取当前用户等级名称
    getCurrentLevelName() {
      const user = this.properties.user as any;
      const levelName = (user && user.currentLevel && user.currentLevel.name) || "银卡";

      return levelName.split("会员")[0];
    },

    // 更新当前等级和卡片索引
    updateCurrentLevel() {
      const user = this.properties.user as any;
      const isLoggedIn = this.properties.isLoggedIn as boolean;
      const currentLevel = this.getCurrentLevelName();
      const levelList = this.data.levelList;
      let currentCardIndex = levelList.indexOf(currentLevel);

      // 如果找不到匹配的等级，默认为银卡（索引0）
      if (currentCardIndex === -1) {
        currentCardIndex = 0;
      }

      // 根据等级名称映射到样式 Tier
      const currentTier =
        this.data.tierMap[currentLevel as keyof typeof this.data.tierMap] || "silver";

      // 计算所有卡片的号码显示
      const cardNumbers = this.calculateAllCardNumbers(currentLevel, isLoggedIn);

      // 格式化丰富数据
      const nickname = (user && user.nickname) || (isLoggedIn ? "茶友" : "尊贵会员");
      const balance =
        user && user.accountBalance !== undefined && user.accountBalance !== null
          ? Number(user.accountBalance).toFixed(2)
          : "0.00";
      const formattedBalance = `¥${balance}`;
      const formattedPoints = String((user && user.currentPoints) || 0);

      // 强制更新数据
      this.setData({
        currentLevel,
        currentTier,
        currentCardIndex,
        nickname,
        formattedBalance,
        formattedPoints,
        silverCardNumber: cardNumbers.silverCardNumber,
        goldCardNumber: cardNumbers.goldCardNumber,
        platinumCardNumber: cardNumbers.platinumCardNumber,
        diamondCardNumber: cardNumbers.diamondCardNumber,
      });

      // 添加延迟确保数据更新完成，并触发swiper更新
      setTimeout(() => {
        // 手动触发swiper组件的更新
        this.triggerEvent("swiperUpdate", { currentCardIndex });
      }, 100);
    },

    // 计算所有卡片的号码显示
    calculateAllCardNumbers(currentLevel: string, isLoggedIn: boolean) {
      const levelList = this.data.levelList;
      const currentIndex = levelList.indexOf(currentLevel);

      const getCardNumberForLevel = (level: string) => {
        if (!isLoggedIn) {
          return "点击登录查看";
        }

        const targetIndex = levelList.indexOf(level);

        if (targetIndex === currentIndex) {
          return "No.1008 0000 699"; // 当前等级显示卡号
        } else if (targetIndex > currentIndex) {
          return "升级后解锁"; // 高于当前等级
        } else {
          return "No.1008 0000 699"; // 低于当前等级，已解锁
        }
      };

      return {
        silverCardNumber: getCardNumberForLevel("银卡"),
        goldCardNumber: getCardNumberForLevel("金卡"),
        platinumCardNumber: getCardNumberForLevel("白金"),
        diamondCardNumber: getCardNumberForLevel("钻石"),
      };
    },

    // 手动设置swiper到指定卡片（用于调试）
    setSwiperToCard(cardIndex: number) {
      this.setData({
        currentCardIndex: cardIndex,
      });
    },

    // 获取当前swiper状态（用于调试）
    getSwiperState() {
      return {
        currentCardIndex: this.data.currentCardIndex,
        currentLevel: this.data.currentLevel,
        levelList: this.data.levelList,
      };
    },
  },
});
