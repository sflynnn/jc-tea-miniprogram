# 商品模块小程序端 API 文档

> 版本：v1.0  
> 更新时间：2024-11-01  
> 基础 URL：`/api/miniprogram`

## 📋 目录

1. [商品展示 API](#1-商品展示-api)
2. [商品搜索 API](#2-商品搜索-api)
3. [商品筛选 API](#3-商品筛选-api)
4. [数据格式说明](#4-数据格式说明)

---

## 1. 商品展示 API

### 1.1 获取商品列表

**接口地址**：`GET /api/miniprogram/products/`

**请求参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | integer | 否 | 页码（默认 1） |
| pageSize | integer | 否 | 每页数量（默认 20，最大 100） |
| teaType | string | 否 | 茶叶类型 |
| brandId | integer | 否 | 品牌 ID |
| originId | integer | 否 | 产地 ID |
| isFeatured | integer | 否 | 是否推荐商品（1=推荐） |
| isNew | integer | 否 | 是否新品（1=新品） |
| priceMin | number | 否 | 最低价格 |
| priceMax | number | 否 | 最高价格 |
| search | string | 否 | 搜索关键词 |
| ordering | string | 否 | 排序方式 |

**排序方式说明**：

- `created_at`: 按创建时间升序
- `-created_at`: 按创建时间降序（默认）
- `sort_order`: 按排序字段升序
- `sale_count`: 按销量升序
- `-sale_count`: 按销量降序
- `view_count`: 按浏览次数升序
- `-view_count`: 按浏览次数降序

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取商品列表成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "西湖龙井",
        "teaType": "green",
        "teaTypeDisplay": "绿茶",
        "brand": {
          "id": 1,
          "name": "经典系列",
          "marketingTag": "热销"
        },
        "origin": {
          "id": 1,
          "name": "西湖区",
          "fullAddress": "浙江省杭州市西湖区",
          "hasGeographicCertification": 1
        },
        "harvestYear": 2024,
        "harvestSeason": "spring",
        "primaryImage": "https://example.com/products/image1.jpg",
        "minPrice": 288.0,
        "maxPrice": 588.0,
        "totalStock": 1000,
        "isFeatured": 1,
        "isNew": 1,
        "productCode": "TEA202401001"
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 20
  }
}
```

**注意事项**：

- 小程序端只返回 `isActive=1`（上架）的商品
- 不返回已删除的商品（`isDeleted=0`）
- 价格为该商品所有规格的最低价和最高价

### 1.2 获取商品详情

**接口地址**：`GET /api/miniprogram/products/{id}/`

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取商品详情成功",
  "data": {
    "id": 1,
    "name": "西湖龙井",
    "productCode": "TEA202401001",
    "subtitle": "明前特级龙井",
    "teaType": "green",
    "teaTypeDisplay": "绿茶",
    "brand": {
      "id": 1,
      "name": "经典系列",
      "marketingTag": "热销"
    },
    "origin": {
      "id": 1,
      "name": "西湖区",
      "fullAddress": "浙江省杭州市西湖区",
      "hasGeographicCertification": 1
    },
    "harvestYear": 2024,
    "harvestSeason": "spring",
    "harvestSeasonDisplay": "春茶",
    "description": "西湖龙井，产自杭州西湖核心产区，明前采摘...",
    "brewingMethod": "85°C水温，3-5分钟",
    "storageMethod": "密封冷藏，避免阳光直射",
    "shelfLife": "18个月",
    "grade": "special",
    "images": [
      {
        "id": 1,
        "imageUrl": "https://example.com/products/image1.jpg",
        "imageType": "main",
        "isPrimary": 1,
        "altText": "西湖龙井主图"
      },
      {
        "id": 2,
        "imageUrl": "https://example.com/products/image2.jpg",
        "imageType": "detail",
        "isPrimary": 0,
        "altText": "细节图"
      }
    ],
    "specifications": [
      {
        "id": 1,
        "specName": "50g装",
        "weight": "50g",
        "packaging": "bag",
        "packagingDisplay": "袋装",
        "salePrice": 288.0,
        "marketPrice": 388.0,
        "priceStatus": 0,
        "isDefault": 1,
        "isActive": 1,
        "discountRate": 25.77,
        "sortOrder": 0
      },
      {
        "id": 2,
        "specName": "100g装",
        "weight": "100g",
        "packaging": "can",
        "packagingDisplay": "罐装",
        "salePrice": 588.0,
        "marketPrice": 788.0,
        "priceStatus": 0,
        "isDefault": 0,
        "isActive": 1,
        "discountRate": 25.38,
        "sortOrder": 1
      }
    ],
    "attributes": [
      {
        "id": 1,
        "attributeName": "香气",
        "attributeValue": "清香持久",
        "attrType": "quality",
        "sortOrder": 0
      },
      {
        "id": 2,
        "attributeName": "口感",
        "attributeValue": "鲜爽回甘",
        "attrType": "quality",
        "sortOrder": 1
      }
    ],
    "minPrice": 288.0,
    "maxPrice": 588.0,
    "isFeatured": 1,
    "isNew": 1,
    "viewCount": 1250,
    "saleCount": 350,
    "createdAt": "2024-01-01T10:00:00Z"
  }
}
```

**注意事项**：

- 访问详情时会自动增加浏览次数（`viewCount`）
- 只返回启用的规格（`isActive=1`）
- 只返回启用的图片（`isActive=1`）

### 1.3 获取推荐商品

**接口地址**：`GET /api/miniprogram/products/featured/`

**请求参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | integer | 否 | 数量限制（默认 10） |

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取推荐商品成功",
  "data": [
    {
      "id": 1,
      "name": "西湖龙井"
      // ... 其他字段（同商品列表）
    }
  ]
}
```

### 1.4 获取新品推荐

**接口地址**：`GET /api/miniprogram/products/new_arrivals/`

**请求参数**：同推荐商品

**响应示例**：同推荐商品

### 1.5 获取热销商品

**接口地址**：`GET /api/miniprogram/products/hot_sales/`

**请求参数**：同推荐商品

**响应示例**：同推荐商品

### 1.6 按茶叶类型分组

**接口地址**：`GET /api/miniprogram/products/by_tea_type/`

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取分类商品成功",
  "data": {
    "green": {
      "count": 30,
      "tea_type_display": "绿茶",
      "products": [
        {
          "id": 1,
          "name": "西湖龙井"
          // ... 其他字段
        }
      ]
    },
    "black": {
      "count": 25,
      "tea_type_display": "红茶",
      "products": [
        // ... 产品列表
      ]
    }
  }
}
```

### 1.7 获取首页数据

**接口地址**：`GET /api/miniprogram/products/home_data/`

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取首页数据成功",
  "data": {
    "banners": [
      {
        "id": 1,
        "name": "西湖龙井",
        "primaryImage": "https://example.com/products/image1.jpg"
        // ... 其他字段
      }
    ],
    "newProducts": [
      // 新品列表（最多6个）
    ],
    "hotProducts": [
      // 热销商品列表（最多6个）
    ],
    "teaTypeProducts": {
      "green": {
        "name": "绿茶",
        "products": [
          // 绿茶商品（最多2个）
        ]
      },
      "black": {
        "name": "红茶",
        "products": [
          // 红茶商品（最多2个）
        ]
      }
    }
  }
}
```

**说明**：

- `banners`: 推荐商品前 3 个，用于轮播展示
- `newProducts`: 新品前 6 个
- `hotProducts`: 按销量排序的前 6 个商品
- `teaTypeProducts`: 六大茶类各取 2 个商品

### 1.8 获取相关商品

**接口地址**：`GET /api/miniprogram/products/{id}/related_products/`

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取相关商品成功",
  "data": [
    {
      "id": 2,
      "name": "明前龙井"
      // ... 其他字段
    }
  ]
}
```

**说明**：

- 返回同品牌或同茶类的商品
- 排除当前商品
- 最多返回 6 个商品

---

## 2. 商品搜索 API

### 2.1 搜索商品

**接口地址**：`GET /api/miniprogram/products/search/`

**请求参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 是 | 搜索关键词 |
| teaType | string | 否 | 茶叶类型筛选 |
| brand | integer | 否 | 品牌 ID 筛选 |
| origin | integer | 否 | 产地 ID 筛选 |
| minPrice | number | 否 | 最低价格 |
| maxPrice | number | 否 | 最高价格 |
| page | integer | 否 | 页码 |
| pageSize | integer | 否 | 每页数量 |

**响应示例**：

```json
{
  "code": "0200",
  "message": "搜索完成",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "西湖龙井",
        "teaTypeDisplay": "绿茶",
        "brandName": "经典系列",
        "originName": "西湖区",
        "harvestYear": 2024,
        "primaryImage": "https://example.com/products/image1.jpg",
        "minPrice": 288.0
      }
    ],
    "total": 10,
    "page": 1,
    "pageSize": 20
  }
}
```

**搜索范围**：

- 商品名称
- 商品描述
- 品牌名称
- 产地名称
- 可搜索的属性值

### 2.2 搜索建议

**接口地址**：`GET /api/miniprogram/products/search_suggestions/`

**请求参数**：
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 是 | 搜索关键词 |

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取搜索建议成功",
  "data": ["西湖龙井", "龙井茶", "经典系列", "浙江省杭州市", "绿茶"]
}
```

**说明**：

- 最多返回 10 个建议
- 包括：商品名称、品牌名称、产地名称
- 按匹配度排序

---

## 3. 商品筛选 API

### 3.1 获取筛选选项

**接口地址**：`GET /api/miniprogram/products/filter_options/`

**响应示例**：

```json
{
  "code": "0200",
  "message": "获取筛选选项成功",
  "data": {
    "teaTypes": [
      { "value": "green", "label": "绿茶" },
      { "value": "black", "label": "红茶" },
      { "value": "oolong", "label": "乌龙茶" },
      { "value": "white", "label": "白茶" },
      { "value": "yellow", "label": "黄茶" },
      { "value": "dark", "label": "黑茶" }
    ],
    "brands": [
      { "id": 1, "name": "经典系列" },
      { "id": 2, "name": "高端系列" },
      { "id": 3, "name": "入门系列" }
    ],
    "origins": [
      { "id": 1, "name": "西湖区" },
      { "id": 2, "name": "武夷山市" },
      { "id": 3, "name": "安溪县" }
    ],
    "priceRanges": [
      { "label": "50元以下", "min": 0, "max": 50 },
      { "label": "50-100元", "min": 50, "max": 100 },
      { "label": "100-200元", "min": 100, "max": 200 },
      { "label": "200-500元", "min": 200, "max": 500 },
      { "label": "500元以上", "min": 500, "max": 9999 }
    ],
    "priceStats": {
      "min_price": 28.0,
      "max_price": 2888.0
    }
  }
}
```

**说明**：

- `teaTypes`: 所有茶叶类型
- `brands`: 有商品的启用品牌列表
- `origins`: 有商品的启用产地列表
- `priceRanges`: 预设价格区间
- `priceStats`: 实际商品价格统计（最低价、最高价）

---

## 4. 数据格式说明

### 4.1 通用响应格式

```json
{
  "code": "响应码",
  "message": "响应消息",
  "data": "响应数据"
}
```

### 4.2 响应码说明

| 响应码 | 说明         |
| ------ | ------------ |
| 0200   | 成功         |
| 0400   | 请求参数错误 |
| 0401   | 未授权       |
| 0404   | 资源不存在   |
| 0500   | 服务器错误   |

### 4.3 布尔值格式

所有布尔值统一使用 0/1 格式：

- `1` = 是/真/启用
- `0` = 否/假/禁用

### 4.4 日期时间格式

统一使用 ISO 8601 格式：`YYYY-MM-DDTHH:mm:ssZ`

### 4.5 价格格式

- 类型：`number`（浮点数）
- 单位：元（CNY）
- 小数位：2 位
- 示例：`288.00`

### 4.6 分页参数和响应格式

**请求参数**：

- `page`: 页码，从 1 开始
- `pageSize`: 每页数量，默认 20，最大 100

**响应格式**：

```json
{
  "list": [], // 数据列表
  "total": 100, // 总记录数
  "page": 1, // 当前页码
  "pageSize": 20 // 每页数量
}
```

### 4.7 茶叶类型枚举

| 值     | 说明   |
| ------ | ------ |
| green  | 绿茶   |
| black  | 红茶   |
| oolong | 乌龙茶 |
| white  | 白茶   |
| yellow | 黄茶   |
| dark   | 黑茶   |

### 4.8 采摘季节枚举

| 值     | 说明 |
| ------ | ---- |
| spring | 春茶 |
| autumn | 秋茶 |

### 4.9 包装方式枚举

| 值   | 说明   |
| ---- | ------ |
| bag  | 袋装   |
| can  | 罐装   |
| box  | 盒装   |
| gift | 礼盒装 |
| bulk | 散装   |

### 4.10 图片类型枚举

| 值      | 说明   |
| ------- | ------ |
| main    | 主图   |
| detail  | 详情图 |
| package | 包装图 |
| brewing | 冲泡图 |

### 4.11 属性类型枚举

| 值            | 说明     |
| ------------- | -------- |
| basic         | 基础属性 |
| quality       | 品质特征 |
| brewing       | 冲泡相关 |
| storage       | 储存相关 |
| certification | 认证信息 |

---

## 注意事项

1. **认证**：所有接口需要在请求头中携带 `Authorization: Bearer <token>`
2. **权限**：基于小程序 JWT 认证，需要先登录获取 token
3. **数据范围**：
   - 只返回 `isActive=1`（上架）的商品
   - 只返回 `isDeleted=0`（未删除）的数据
   - 规格、图片等关联数据也需满足启用条件
4. **浏览统计**：访问商品详情会自动增加浏览次数
5. **价格计算**：
   - `minPrice`: 该商品所有启用规格的最低销售价
   - `maxPrice`: 该商品所有启用规格的最高销售价
6. **字段命名**：所有 API 字段统一使用小驼峰命名（camelCase）
7. **缓存建议**：
   - 筛选选项可以缓存较长时间（30 分钟）
   - 商品列表建议缓存 5-10 分钟
   - 商品详情建议缓存 3-5 分钟
8. **性能优化**：
   - 列表接口使用分页，避免一次性加载过多数据
   - 搜索接口建议配合搜索建议使用，提升用户体验

---

## 使用示例

### 示例 1：获取首页数据

```javascript
// 请求
GET /api/miniprogram/products/home_data/
Authorization: Bearer <token>

// 响应
{
  "code": "0200",
  "message": "获取首页数据成功",
  "data": {
    "banners": [...],
    "newProducts": [...],
    "hotProducts": [...],
    "teaTypeProducts": {...}
  }
}
```

### 示例 2：搜索商品

```javascript
// 请求
GET /api/miniprogram/products/search/?keyword=龙井&teaType=green&minPrice=100&maxPrice=500
Authorization: Bearer <token>

// 响应
{
  "code": "0200",
  "message": "搜索完成",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "西湖龙井",
        "minPrice": 288.00,
        // ... 其他字段
      }
    ],
    "total": 5,
    "page": 1,
    "pageSize": 20
  }
}
```

### 示例 3：获取商品详情

```javascript
// 请求
GET /api/miniprogram/products/1/
Authorization: Bearer <token>

// 响应
{
  "code": "0200",
  "message": "获取商品详情成功",
  "data": {
    "id": 1,
    "name": "西湖龙井",
    "images": [...],
    "specifications": [...],
    "attributes": [...],
    // ... 其他字段
  }
}
```
