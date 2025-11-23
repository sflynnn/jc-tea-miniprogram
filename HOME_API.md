# 🏠 主页配置模块 API 文档（通用两模型架构）

> **模块**: home - 主页配置  
> **版本**: v2.0（重构版）  
> **更新时间**: 2025-11-22

---

## 📋 架构说明

### 设计理念

**极简通用设计**：用 2 个模型覆盖所有首页区块

```
PageSection (区块) + SectionItem (内容) = 完整首页
```

### 区块类型（7 种）

| 类型               | 说明     | 用途                 |
| ------------------ | -------- | -------------------- |
| `banner`           | 轮播图   | 顶部大图轮播         |
| `shop_info`        | 店铺信息 | 店铺基础信息展示     |
| `quick_links`      | 快捷入口 | 快捷功能按钮         |
| `promotion_card`   | 推广卡片 | 会员充值等推广横幅   |
| `product_carousel` | 商品轮播 | 当季新品、热卖商品等 |
| `text_module`      | 文字模块 | 企业文化等文字内容   |
| `shop_list`        | 店铺列表 | 附近店铺列表         |

### 内容类型（5 种）

| 类型      | 说明 | 用途               |
| --------- | ---- | ------------------ |
| `image`   | 图片 | 轮播图、推广图     |
| `product` | 商品 | 商品轮播中的商品项 |
| `shop`    | 店铺 | 店铺信息、附近店铺 |
| `link`    | 链接 | 快捷入口           |
| `text`    | 文字 | 企业文化等文字内容 |

---

## 📱 小程序端 API

### 1. 获取完整首页数据 ⭐ 核心接口

**接口**: `GET /api/home/app/page/`

**功能**: 一个接口返回所有已发布的首页区块及其内容

**认证**: 无需认证

**Query Parameters**:

| 参数          | 类型   | 必填 | 说明         |
| ------------- | ------ | ---- | ------------ |
| `sectionType` | string | 否   | 区块类型过滤 |

**Response**: ✅ 已测试通过

```json
{
  "success": true,
  "code": "0000",
  "message": "获取首页数据成功",
  "data": {
    "sections": [
      {
        "id": 1,
        "sectionType": "banner",
        "title": "首页轮播",
        "subtitle": "",
        "config": {
          "autoPlay": true,
          "interval": 3000,
          "indicatorDots": true
        },
        "position": 1,
        "items": [
          {
            "id": 1,
            "itemType": "image",
            "title": "新品上市 - 云南普洱茶",
            "subtitle": "限时特惠 8折优惠",
            "imageUrl": null,
            "linkType": "product",
            "linkId": 13,
            "linkUrl": null,
            "extraData": {},
            "sortOrder": 1
          }
        ]
      },
      {
        "id": 2,
        "sectionType": "quick_links",
        "title": "快捷入口",
        "position": 2,
        "items": [
          {
            "title": "浏览香品",
            "subtitle": "寻香心仪香品",
            "linkType": "category",
            "linkId": 1,
            "extraData": {
              "icon": "icon-xiangpin",
              "bgColor": "#F5E6D3"
            }
          }
        ]
      }
    ]
  }
}
```

**前端使用示例**:

```javascript
// 小程序 onLoad 时一次性获取所有首页数据
async onLoad() {
  const res = await wx.request({
    url: '/api/home/app/page/',
    method: 'GET'
  });

  const sections = res.data.data.sections;

  // 按区块类型分组处理
  sections.forEach(section => {
    switch(section.sectionType) {
      case 'banner':
        this.setData({ banners: section.items });
        break;
      case 'quick_links':
        this.setData({ quickLinks: section.items });
        break;
      case 'product_carousel':
        if (section.title === '当季新品') {
          this.setData({ seasonalProducts: section.items });
        } else if (section.title === '热卖商品') {
          this.setData({ hotProducts: section.items });
        }
        break;
      case 'shop_info':
        this.setData({ shopInfo: section.items[0] });
        break;
    }
  });
}
```

---

### 2. 根据类型获取区块

**接口**: `GET /api/home/app/sections/{sectionType}/`

**功能**: 获取特定类型的区块（用于单独刷新某个区块）

**认证**: 无需认证

**测试状态**: ✅ 已测试通过

**示例**:

```bash
# 获取店铺信息
GET /api/home/app/sections/shop_info/

# 获取轮播图
GET /api/home/app/sections/banner/

# 获取商品轮播
GET /api/home/app/sections/product_carousel/
```

**Response**:

```json
{
  "success": true,
  "data": {
    "id": 7,
    "sectionType": "shop_info",
    "title": "店铺信息",
    "items": [
      {
        "itemType": "shop",
        "title": "静昌茶业",
        "content": "静昌茶业成立于2010年...",
        "extraData": {
          "phone": "400-888-6666",
          "address": "云南省普洱市思茅区茶马古道1号",
          "businessHours": "9:00-21:00",
          "latitude": 22.777321,
          "longitude": 100.972344
        }
      }
    ]
  }
}
```

---

## 🔐 管理端 API

### 区块管理

#### 获取区块列表

`GET /api/home/admin/sections/`

#### 创建区块

`POST /api/home/admin/sections/`

**Request Body**:

```json
{
  "sectionType": "product_carousel",
  "title": "当季新品",
  "subtitle": "",
  "config": {
    "showCountdown": true,
    "countdownEndTime": "2025-12-31 23:59:59",
    "displayCount": 5
  },
  "position": 4,
  "isPublished": 1
}
```

#### 批量更新位置

`POST /api/home/admin/sections/batch_sort/`

```json
{
  "positionData": [
    { "id": 1, "position": 1 },
    { "id": 2, "position": 2 }
  ]
}
```

#### 批量发布/下架

`POST /api/home/admin/sections/batch_publish/`

```json
{
  "ids": [1, 2, 3],
  "isPublished": 1
}
```

---

### 内容项管理

#### 获取内容项列表

`GET /api/home/admin/items/?sectionId=1`

#### 创建内容项

`POST /api/home/admin/items/`

**Request Body** (multipart/form-data):

```json
{
  "section": 1,
  "itemType": "image",
  "title": "新品上市",
  "subtitle": "限时特惠",
  "image": "<binary>",
  "linkType": "product",
  "linkId": 13,
  "extraData": {},
  "sortOrder": 1
}
```

#### 批量更新排序

`POST /api/home/admin/items/batch_sort/`

---

## 🎯 典型配置示例

### 示例 1: 顶部轮播图

```json
// 创建轮播图区块
POST /api/home/admin/sections/
{
  "sectionType": "banner",
  "title": "首页轮播",
  "config": {
    "autoPlay": true,
    "interval": 3000,
    "indicatorDots": true
  },
  "position": 1
}

// 添加轮播项
POST /api/home/admin/items/
{
  "section": 1,
  "itemType": "image",
  "title": "新品上市",
  "image": "<upload>",
  "linkType": "product",
  "linkId": 13
}
```

---

### 示例 2: 当季新品（带倒计时）

```json
// 创建当季新品区块
POST /api/home/admin/sections/
{
  "sectionType": "product_carousel",
  "title": "当季新品",
  "config": {
    "showCountdown": true,
    "countdownEndTime": "2025-12-31 23:59:59",
    "displayCount": 5,
    "scrollable": true
  },
  "position": 4
}

// 添加商品项
POST /api/home/admin/items/
{
  "section": 4,
  "itemType": "product",
  "linkType": "product",
  "linkId": 13,
  "extraData": {
    "tag": "新品",
    "discount": "限时8折"
  }
}
```

---

### 示例 3: 快捷入口

```json
// 创建快捷入口区块
POST /api/home/admin/sections/
{
  "sectionType": "quick_links",
  "title": "快捷入口",
  "config": {
    "layout": "grid",
    "columns": 2
  },
  "position": 2
}

// 添加入口项
POST /api/home/admin/items/
{
  "section": 2,
  "itemType": "link",
  "title": "浏览香品",
  "subtitle": "寻香心仪香品",
  "linkType": "category",
  "linkId": 1,
  "extraData": {
    "icon": "icon-xiangpin",
    "bgColor": "#F5E6D3"
  }
}
```

---

### 示例 4: 企业文化

```json
// 创建企业文化区块
POST /api/home/admin/sections/
{
  "sectionType": "text_module",
  "title": "企业文化",
  "config": {
    "bgColor": "#F5F5F5",
    "keywords": ["匠心", "品质", "文化传承"]
  },
  "position": 5
}

// 添加文字内容
POST /api/home/admin/items/
{
  "section": 5,
  "itemType": "text",
  "content": "致力于，作为深耕普洱茶领域的百年品牌...",
  "extraData": {
    "align": "center",
    "fontSize": 14
  }
}
```

---

## 📊 数据结构说明

### config 字段（区块配置）

不同区块类型的 config 示例：

```javascript
// banner (轮播图)
{
  "autoPlay": true,
  "interval": 3000,
  "indicatorDots": true
}

// product_carousel (商品轮播)
{
  "showCountdown": true,
  "countdownEndTime": "2025-12-31 23:59:59",
  "displayCount": 5,
  "scrollable": true
}

// quick_links (快捷入口)
{
  "layout": "grid",
  "columns": 2
}

// promotion_card (推广卡片)
{
  "bgColor": "#1976D2",
  "textColor": "#FFFFFF",
  "buttonText": "立即充值"
}

// text_module (文字模块)
{
  "bgColor": "#F5F5F5",
  "keywords": ["匠心", "品质", "文化传承"]
}
```

### extraData 字段（内容项额外数据）

不同内容类型的 extraData 示例：

```javascript
// product (商品)
{
  "tag": "新品",
  "discount": "限时8折"
}

// shop (店铺)
{
  "phone": "400-888-6666",
  "address": "云南省普洱市...",
  "businessHours": "9:00-21:00",
  "latitude": 22.777321,
  "longitude": 100.972344
}

// link (链接)
{
  "icon": "icon-xiangpin",
  "bgColor": "#F5E6D3"
}

// text (文字)
{
  "align": "center",
  "fontSize": 14
}
```

---

## 🎨 前端使用完整示例

### 小程序主页加载

```javascript
Page({
  data: {
    banners: [],
    quickLinks: [],
    seasonalProducts: [],
    hotProducts: [],
    shopInfo: null,
    culture: null,
  },

  async onLoad() {
    await this.loadHomePage();
  },

  async loadHomePage() {
    const res = await wx.request({
      url: "/api/home/app/page/",
      method: "GET",
    });

    const sections = res.data.data.sections;

    // 遍历所有区块，分组处理
    sections.forEach((section) => {
      switch (section.sectionType) {
        case "banner":
          this.setData({ banners: section.items });
          break;

        case "quick_links":
          this.setData({ quickLinks: section.items });
          break;

        case "product_carousel":
          // 通过标题区分不同的商品轮播
          if (section.title === "当季新品") {
            this.setData({
              seasonalProducts: section.items,
              seasonalConfig: section.config, // 倒计时配置
            });
          } else if (section.title === "热卖商品") {
            this.setData({ hotProducts: section.items });
          }
          break;

        case "shop_info":
          this.setData({ shopInfo: section.items[0] });
          break;

        case "text_module":
          this.setData({
            cultureText: section.items[0].content,
            cultureKeywords: section.config.keywords,
          });
          break;
      }
    });
  },

  // 处理轮播图点击
  onBannerClick(e) {
    const item = e.currentTarget.dataset.item;
    this.handleLinkJump(item);
  },

  // 处理快捷入口点击
  onQuickLinkClick(e) {
    const item = e.currentTarget.dataset.item;
    this.handleLinkJump(item);
  },

  // 通用链接跳转处理
  handleLinkJump(item) {
    const { linkType, linkId, linkUrl } = item;

    if (linkType === "product") {
      wx.navigateTo({ url: `/pages/product/detail?id=${linkId}` });
    } else if (linkType === "category") {
      wx.navigateTo({ url: `/pages/category/list?id=${linkId}` });
    } else if (linkType === "page") {
      wx.navigateTo({ url: linkUrl });
    } else if (linkType === "url") {
      // 打开 WebView 或处理外链
    }
  },
});
```

---

## 📊 初始化数据

运行 `python manage.py init_home_data` 后的数据：

| 区块     | 内容数量 | 说明                     |
| -------- | -------- | ------------------------ |
| 首页轮播 | 3 项     | 2 个商品 + 1 个活动页    |
| 快捷入口 | 2 项     | 浏览香品、预约茶室       |
| 会员充值 | 1 项     | 充值推广卡片             |
| 当季新品 | 5 项     | 5 个商品（带倒计时配置） |
| 企业文化 | 1 项     | 企业文化文字             |
| 热卖商品 | 4 项     | 4 个商品                 |
| 店铺信息 | 1 项     | 店铺基础信息             |

**总计**: 7 个区块，17 个内容项

---

## 🎯 设计优势

### 1. 极简 ✅

- 只有 2 个模型
- 代码量减少 60%
- 维护成本低

### 2. 灵活 ✅

- JSON 配置支持任意扩展
- 新增区块类型无需改表
- 适应各种首页布局

### 3. 统一 ✅

- 所有区块使用相同的数据结构
- 前端处理逻辑统一
- 一个接口搞定

### 4. 高效 ✅

- Prefetch 优化查询
- 一次请求获取所有数据
- 减少网络开销

---

## 🔗 相关文档

- [主页配置模块设计概览](../HOME_MODULE_DESIGN.md)
- [OpenAPI 规范 - 管理端](../../home_admin_api_openapi.json)
- [OpenAPI 规范 - 小程序端](../../home_miniprogram_api_openapi.json)
- [项目规划路线图](../PROJECT_ROADMAP.md)

---

**文档版本**: v2.0（重构版 - 通用两模型架构）  
**最后更新**: 2025-11-22
