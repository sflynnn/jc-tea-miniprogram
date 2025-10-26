Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 用户信息
    user: {
      type: Object,
      value: {}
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
    // VIP等级映射表
    vipLevelMap: {
      '银卡': 'VIP1',
      '金卡': 'VIP2', 
      '白金': 'VIP3',
      '钻石': 'VIP4'
    },
    // 等级列表
    levelList: ['银卡', '金卡', '白金', '钻石'],
    // 当前用户等级
    currentLevel: '银卡',
    // 当前卡片索引（用于swiper定位）
    currentCardIndex: 0,
    // 所有VIP图片
    silverVipImage: '/assets/images/VIP1.jpg',
    goldVipImage: '/assets/images/VIP2.jpg',
    platinumVipImage: '/assets/images/VIP3.jpg',
    diamondVipImage: '/assets/images/VIP4.jpg',
    // 卡片号码显示
    silverCardNumber: '点击登录查看',
    goldCardNumber: '点击登录查看',
    platinumCardNumber: '点击登录查看',
    diamondCardNumber: '点击登录查看'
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
    }
  },

  /**
   * 监听属性变化
   */
  observers: {
    'user.**': function() {
      this.updateCurrentLevel();
    },
    'isLoggedIn': function() {
      this.updateCurrentLevel();
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    // 会员卡点击事件
    onCardTap() {
      const isExpanded = this.properties.isExpanded as boolean;
      this.triggerEvent('cardtap', { 
        isExpanded: !isExpanded
      });
    },

    // 登录提示
    onLoginPrompt() {
      this.triggerEvent('loginprompt');
    },

    // 获取VIP图片路径
    getVipImagePath(levelName: string) {
      const vipLevel = this.data.vipLevelMap[levelName as keyof typeof this.data.vipLevelMap] || 'VIP1';
      // 小程序中尝试不同的路径格式
      const paths = [
        `/assets/images/${vipLevel}.jpg`,           // 绝对路径
        `../../assets/images/${vipLevel}.jpg`,       // 相对路径
        `./assets/images/${vipLevel}.jpg`,           // 当前目录
        `assets/images/${vipLevel}.jpg`              // 无前缀
      ];
      
      // 优先使用绝对路径，但也记录其他选项用于调试
      return paths[0];
    },

    // 获取当前用户等级名称
    getCurrentLevelName() {
      const user = this.properties.user as any;
      const levelName = (user && user.currentLevel && user.currentLevel.name) || '银卡';
      
      return levelName.split('会员')[0];
    },

    // 更新当前等级和卡片索引
    updateCurrentLevel() {
      const currentLevel = this.getCurrentLevelName();
      const levelList = this.data.levelList;
      let currentCardIndex = levelList.indexOf(currentLevel);
      const isLoggedIn = this.properties.isLoggedIn as boolean;
      
      // 如果找不到匹配的等级，默认为银卡（索引0）
      if (currentCardIndex === -1) {
        console.warn('未找到匹配的等级，使用默认银卡:', currentLevel);
        currentCardIndex = 0;
      }
      
      // 计算所有卡片的号码显示
      const cardNumbers = this.calculateAllCardNumbers(currentLevel, isLoggedIn);
      
      // 强制更新数据
      this.setData({
        currentLevel,
        currentCardIndex,
        silverCardNumber: cardNumbers.silverCardNumber,
        goldCardNumber: cardNumbers.goldCardNumber,
        platinumCardNumber: cardNumbers.platinumCardNumber,
        diamondCardNumber: cardNumbers.diamondCardNumber
      });
      
      // 添加延迟确保数据更新完成，并触发swiper更新
      setTimeout(() => {
        // 手动触发swiper组件的更新
        this.triggerEvent('swiperUpdate', { currentCardIndex });
      }, 100);
    },

    // 计算所有卡片的号码显示
    calculateAllCardNumbers(currentLevel: string, isLoggedIn: boolean) {
      const levelList = this.data.levelList;
      const currentIndex = levelList.indexOf(currentLevel);
      
      const getCardNumberForLevel = (level: string) => {
        if (!isLoggedIn) {
          return '点击登录查看';
        }
        
        const targetIndex = levelList.indexOf(level);
        
        if (targetIndex === currentIndex) {
          return 'No.1008 0000 699'; // 当前等级显示卡号
        } else if (targetIndex > currentIndex) {
          return '升级后解锁'; // 高于当前等级
        } else {
          return 'No.1008 0000 699'; // 低于当前等级，已解锁
        }
      };
      
      return {
        silverCardNumber: getCardNumberForLevel('银卡'),
        goldCardNumber: getCardNumberForLevel('金卡'),
        platinumCardNumber: getCardNumberForLevel('白金'),
        diamondCardNumber: getCardNumberForLevel('钻石')
      };
    },

    // 手动设置swiper到指定卡片（用于调试）
    setSwiperToCard(cardIndex: number) {
      this.setData({
        currentCardIndex: cardIndex
      });
    },

    // 获取当前swiper状态（用于调试）
    getSwiperState() {
      return {
        currentCardIndex: this.data.currentCardIndex,
        currentLevel: this.data.currentLevel,
        levelList: this.data.levelList
      };
    }

  }
});
