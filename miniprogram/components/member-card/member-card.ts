import { levelsApi, type MemberLevel } from "../../services/api/levels.js";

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
  },

  /**
   * 组件的初始数据
   */
  data: {
    // 等级列表（从接口获取）
    levels: [] as MemberLevel[],
    // 是否正在加载
    loading: true,
    // 当前用户等级code
    currentLevelCode: "normal",
    // 当前用户等级信息
    currentLevelInfo: null as MemberLevel | null,
    // 当前卡片索引（用于swiper定位）
    currentCardIndex: 0,
    // 用户信息显示
    nickname: "尊贵会员",
    formattedBalance: "¥0.00",
    formattedPoints: "0",
  },

  /**
   * 组件的生命周期
   */
  lifetimes: {
    attached() {
      // 加载等级列表
      this.fetchLevels();
    },
  },

  /**
   * 监听属性变化
   */
  observers: {
    "user.**": function () {
      this.updateUserDisplay();
    },
    isLoggedIn: function () {
      this.updateUserDisplay();
    },
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 获取等级列表
     */
    async fetchLevels() {
      try {
        this.setData({ loading: true });
        const response = await levelsApi.getLevelsList();

        if (response.code === "0000" && response.data?.levels) {
          // 按 levelOrder 排序
          const levels = response.data.levels.sort(
            (a, b) => a.levelOrder - b.levelOrder
          );

          this.setData({
            levels,
            loading: false,
          });

          // 更新用户显示
          this.updateUserDisplay();
        } else {
          console.error("获取等级列表失败:", response.message);
          this.setData({ loading: false });
        }
      } catch (error) {
        console.error("获取等级列表异常:", error);
        this.setData({ loading: false });
      }
    },

    /**
     * 更新用户显示信息
     */
    updateUserDisplay() {
      const user = this.properties.user as any;
      const isLoggedIn = this.properties.isLoggedIn as boolean;
      const levels = this.data.levels;

      // 获取当前用户等级code
      const currentLevelCode =
        (user && user.currentLevel && user.currentLevel.code) || "normal";

      // 查找当前等级在列表中的索引
      let currentCardIndex = levels.findIndex(
        (level) => level.code === currentLevelCode
      );
      if (currentCardIndex === -1) {
        currentCardIndex = 0;
      }

      // 获取当前等级信息
      const currentLevelInfo = levels[currentCardIndex] || null;

      // 格式化用户数据
      const nickname =
        (user && user.nickname) || (isLoggedIn ? "茶友" : "尊贵会员");
      const balance =
        user && user.accountBalance !== undefined && user.accountBalance !== null
          ? Number(user.accountBalance).toFixed(2)
          : "0.00";
      const formattedBalance = `¥${balance}`;
      const formattedPoints = String((user && user.currentPoints) || 0);

      this.setData({
        currentLevelCode,
        currentLevelInfo,
        currentCardIndex,
        nickname,
        formattedBalance,
        formattedPoints,
      });
    },

    /**
     * 会员卡点击事件
     */
    onCardTap() {
      const isExpanded = this.properties.isExpanded as boolean;
      this.triggerEvent("cardtap", {
        isExpanded: !isExpanded,
      });
    },

    /**
     * 登录提示
     */
    onLoginPrompt() {
      this.triggerEvent("loginprompt");
    },

    /**
     * 判断等级是否已解锁
     */
    isLevelUnlocked(levelCode: string): boolean {
      const levels = this.data.levels;
      const currentLevelCode = this.data.currentLevelCode;

      const currentIndex = levels.findIndex(
        (level) => level.code === currentLevelCode
      );
      const targetIndex = levels.findIndex((level) => level.code === levelCode);

      return targetIndex <= currentIndex;
    },

    /**
     * 获取等级卡片显示信息
     */
    getLevelCardInfo(level: MemberLevel) {
      const isLoggedIn = this.properties.isLoggedIn as boolean;
      const user = this.properties.user as any;
      const isUnlocked = this.isLevelUnlocked(level.code);
      const isCurrent = level.code === this.data.currentLevelCode;

      return {
        ...level,
        isUnlocked,
        isCurrent,
        cardNumber: !isLoggedIn
          ? "点击登录查看"
          : isUnlocked
          ? `No.${user?.id || "0000"}`
          : "升级后解锁",
      };
    },

    /**
     * Swiper 切换事件
     */
    onSwiperChange(e: any) {
      const { current } = e.detail;
      this.setData({ currentCardIndex: current });
    },
  },
});
