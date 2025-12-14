// crane-loading.ts
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 是否显示
    visible: {
      type: Boolean,
      value: false,
    },
    // 加载文字
    text: {
      type: String,
      value: "",
    },
    // 是否启用旋转动画
    rotating: {
      type: Boolean,
      value: true,
    },
    // 尺寸大小：small, medium, large
    size: {
      type: String,
      value: "medium",
    },
  },

  /**
   * 组件的初始数据
   */
  data: {},

  /**
   * 组件的方法列表
   */
  methods: {},
});

