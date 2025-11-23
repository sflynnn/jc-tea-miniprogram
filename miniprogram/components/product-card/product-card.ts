/**
 * 商品卡片组件
 */

import type { Product } from "../../services/api/products";

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 商品数据
    product: {
      type: Object as any,
      value: null,
    },
    
    // 卡片样式：default-默认, horizontal-横向, large-大卡片
    layout: {
      type: String,
      value: "default",
    },
    
    // 是否显示标签（推荐、新品等）
    showTags: {
      type: Boolean,
      value: true,
    },
    
    // 是否显示按钮
    showButton: {
      type: Boolean,
      value: true,
    },
    
    // 按钮文字
    buttonText: {
      type: String,
      value: "立即购买",
    },
  },

  /**
   * 组件的初始数据
   */
  data: {},

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 点击卡片
     */
    onCardTap() {
      const product = this.properties.product as Product;
      if (!product) return;
      
      this.triggerEvent("cardTap", { product });
      
      // 默认跳转到商品详情页
      wx.navigateTo({
        url: `/pages/product-detail/product-detail?id=${product.id}`,
      });
    },
    
    /**
     * 点击按钮
     */
    onButtonTap() {
      const product = this.properties.product as Product;
      if (!product) return;
      
      this.triggerEvent("buttonTap", { product });
    },
    
    /**
     * 获取价格显示
     */
    getPriceDisplay(): string {
      const product = this.properties.product as Product;
      if (!product) return "¥0.00";
      
      // 检查价格是否有效
      const minPrice = product.minPrice ?? 0;
      const maxPrice = product.maxPrice ?? 0;
      
      // 如果两个价格都为0或无效，返回待定
      if (minPrice === 0 && maxPrice === 0) {
        return "价格待定";
      }
      
      // 如果最小价格和最大价格相同，只显示一个价格
      if (minPrice === maxPrice) {
        return `¥${minPrice.toFixed(2)}`;
      } else {
        // 显示价格区间
        return `¥${minPrice.toFixed(2)} - ¥${maxPrice.toFixed(2)}`;
      }
    },
    
    /**
     * 获取标签列表
     */
    getTagList(): Array<{ text: string; type: string }> {
      const product = this.properties.product as Product;
      if (!product || !this.properties.showTags) return [];
      
      const tags: Array<{ text: string; type: string }> = [];
      
      if (product.isFeatured === 1) {
        tags.push({ text: "推荐", type: "featured" });
      }
      
      if (product.isNew === 1) {
        tags.push({ text: "新品", type: "new" });
      }
      
      return tags;
    },
    
    /**
     * 图片加载失败
     */
    onImageError() {
      console.error("商品图片加载失败");
      // 可以设置默认图片
    },
  },
  
  /**
   * 生命周期函数
   */
  lifetimes: {
    attached() {
      // 组件实例被放入页面节点树后执行
    },
    
    detached() {
      // 组件实例被从页面节点树移除时执行
    },
  },
  
  /**
   * 组件所在页面的生命周期
   */
  pageLifetimes: {
    show() {
      // 页面被展示
    },
    
    hide() {
      // 页面被隐藏
    },
  },
});

