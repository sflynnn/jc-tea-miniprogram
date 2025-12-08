# 用户地址管理 - 小程序端 API 文档

## 📋 概述

小程序端地址管理模块提供用户自主管理地址功能，包括 CRUD、设置默认地址等操作。

**特点**：

- ✅ 自动权限控制，只能操作自己的地址
- ✅ 最多 10 个地址限制
- ✅ 自动默认地址管理
- ✅ 无分页，返回所有地址

---

## 🔐 认证方式

- **认证方式**：MiniProgramJWTAuthentication
- **权限控制**：自动过滤，仅能操作当前用户的地址
- **Header**：`Authorization: Bearer <access_token>`

---

## 📍 基础路径

```
/api/miniprogram/miniprogram/addresses/
```

---

## API 端点

### 1. 获取我的地址列表

**请求**

```http
GET /api/miniprogram/miniprogram/addresses/
```

**查询参数**

| 参数       | 类型   | 必填 | 说明                        |
| ---------- | ------ | ---- | --------------------------- |
| `ordering` | string | 否   | 排序 (createdAt, isDefault) |

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "获取成功",
  "data": {
    "addresses": [
      {
        "id": 1,
        "userId": 10,
        "userNickname": "张三",
        "contactName": "张三",
        "contactPhone": "13800138000",
        "province": "广东省",
        "city": "深圳市",
        "district": "南山区",
        "addressDetail": "科技园南区深圳湾科技生态园10栋A座",
        "postalCode": "518000",
        "tag": "公司",
        "isDefault": 1,
        "fullAddress": "广东省深圳市南山区科技园南区深圳湾科技生态园10栋A座",
        "isActive": 1,
        "createdAt": "2024-01-01T12:00:00Z",
        "updatedAt": "2024-01-01T12:00:00Z"
      }
    ],
    "total": 3,
    "maxCount": 10
  }
}
```

---

### 2. 创建地址

**请求**

```http
POST /api/miniprogram/miniprogram/addresses/
Content-Type: application/json
```

**请求体（小驼峰）**

```json
{
  "contactName": "张三",
  "contactPhone": "13800138000",
  "province": "广东省",
  "city": "深圳市",
  "district": "南山区",
  "addressDetail": "科技园南区深圳湾科技生态园10栋A座",
  "postalCode": "518000",
  "tag": "公司",
  "isDefault": 1
}
```

**字段说明**

| 字段            | 类型   | 必填 | 说明           | 默认值 |
| --------------- | ------ | ---- | -------------- | ------ |
| `contactName`   | string | ✅   | 联系人姓名     | -      |
| `contactPhone`  | string | ✅   | 联系人手机     | -      |
| `province`      | string | ✅   | 省份           | -      |
| `city`          | string | ✅   | 城市           | -      |
| `district`      | string | ✅   | 区/县          | -      |
| `addressDetail` | string | ✅   | 详细地址       | -      |
| `postalCode`    | string | ❌   | 邮政编码       | ""     |
| `tag`           | string | ❌   | 地址标签       | ""     |
| `isDefault`     | number | ❌   | 是否默认 (0/1) | 0      |

**说明**：

- 无需提供 `userId`，自动关联当前登录用户
- 第一个地址会自动设为默认
- 达到 10 个地址限制时无法创建

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "地址创建成功",
  "data": {
    "id": 1,
    "contactName": "张三",
    "contactPhone": "13800138000",
    "province": "广东省",
    "city": "深圳市",
    "district": "南山区",
    "addressDetail": "科技园南区深圳湾科技生态园10栋A座",
    "postalCode": "518000",
    "tag": "公司",
    "isDefault": 1,
    "fullAddress": "广东省深圳市南山区科技园南区深圳湾科技生态园10栋A座",
    "isActive": 1,
    "createdAt": "2024-01-01T12:00:00Z",
    "updatedAt": "2024-01-01T12:00:00Z"
  }
}
```

**错误示例**

```json
{
  "code": 400,
  "success": false,
  "message": "最多只能添加10个地址",
  "data": null
}
```

---

### 3. 获取地址详情

**请求**

```http
GET /api/miniprogram/miniprogram/addresses/{id}/
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "success",
  "data": {
    "id": 1,
    "contactName": "张三",
    "contactPhone": "13800138000",
    "province": "广东省",
    "city": "深圳市",
    "district": "南山区",
    "addressDetail": "科技园南区深圳湾科技生态园10栋A座",
    "isDefault": 1,
    ...
  }
}
```

---

### 4. 更新地址

**请求**

```http
PUT /api/miniprogram/miniprogram/addresses/{id}/
PATCH /api/miniprogram/miniprogram/addresses/{id}/
Content-Type: application/json
```

**请求体**（所有字段可选）

```json
{
  "contactName": "李四",
  "tag": "家",
  "isDefault": 1
}
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "地址更新成功",
  "data": {
    "id": 1,
    "contactName": "李四",
    "tag": "家",
    ...
  }
}
```

---

### 5. 删除地址

**请求**

```http
DELETE /api/miniprogram/miniprogram/addresses/{id}/
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "地址删除成功",
  "data": null
}
```

**说明**：

- 软删除，不会真正从数据库删除
- 删除默认地址后，会自动设置另一个地址为默认
- 只能删除自己的地址

---

### 6. 获取默认地址

**请求**

```http
GET /api/miniprogram/miniprogram/addresses/default/
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "success",
  "data": {
    "id": 1,
    "isDefault": 1,
    ...
  }
}
```

**无默认地址**

```json
{
  "code": 404,
  "success": false,
  "message": "暂无默认地址",
  "data": null
}
```

---

### 7. 设置默认地址

**请求**

```http
POST /api/miniprogram/miniprogram/addresses/{id}/set-default/
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "设置默认地址成功",
  "data": {
    "id": 1,
    "isDefault": 1,
    ...
  }
}
```

**说明**：

- 自动取消其他地址的默认状态
- 只能设置自己的地址为默认

---

### 8. 获取地址数量统计

**请求**

```http
GET /api/miniprogram/miniprogram/addresses/count/
```

**响应**

```json
{
  "code": 200,
  "success": true,
  "message": "success",
  "data": {
    "currentCount": 3,
    "maxCount": 10,
    "canAddMore": true
  }
}
```

---

## 🎯 使用示例

### 1. 获取地址列表

```javascript
wx.request({
  url: "https://api.example.com/api/miniprogram/miniprogram/addresses/",
  method: "GET",
  header: {
    Authorization: "Bearer " + wx.getStorageSync("token"),
  },
  success: (res) => {
    const { addresses, total, maxCount } = res.data.data;
    console.log(`当前有 ${total} 个地址，最多可添加 ${maxCount} 个`);
    this.setData({ addressList: addresses });
  },
});
```

### 2. 创建地址

```javascript
wx.request({
  url: "https://api.example.com/api/miniprogram/miniprogram/addresses/",
  method: "POST",
  header: {
    Authorization: "Bearer " + wx.getStorageSync("token"),
    "Content-Type": "application/json",
  },
  data: {
    contactName: "张三",
    contactPhone: "13800138000",
    province: "广东省",
    city: "深圳市",
    district: "南山区",
    addressDetail: "科技园南区深圳湾科技生态园10栋A座",
    postalCode: "518000",
    tag: "公司",
    isDefault: 1,
  },
  success: (res) => {
    if (res.data.success) {
      wx.showToast({ title: "地址创建成功", icon: "success" });
      // 刷新地址列表
      this.getAddressList();
    }
  },
  fail: (err) => {
    if (err.data.message === "最多只能添加10个地址") {
      wx.showToast({ title: "地址数量已达上限", icon: "none" });
    }
  },
});
```

### 3. 设置默认地址

```javascript
wx.request({
  url: `https://api.example.com/api/miniprogram/miniprogram/addresses/${addressId}/set-default/`,
  method: "POST",
  header: {
    Authorization: "Bearer " + wx.getStorageSync("token"),
  },
  success: (res) => {
    wx.showToast({ title: "设置成功", icon: "success" });
    // 刷新地址列表
    this.getAddressList();
  },
});
```

### 4. 选择地址（下单时）

```javascript
// 方法1：获取默认地址
getDefaultAddress() {
  wx.request({
    url: "https://api.example.com/api/miniprogram/miniprogram/addresses/default/",
    method: "GET",
    header: {
      Authorization: "Bearer " + wx.getStorageSync("token"),
    },
    success: (res) => {
      if (res.data.success) {
        const defaultAddress = res.data.data;
        this.setData({ selectedAddress: defaultAddress });
        // 使用默认地址进行下单
        this.createOrder(defaultAddress);
      } else {
        // 没有默认地址，跳转到地址选择页面
        wx.navigateTo({
          url: "/pages/address/list",
        });
      }
    },
  });
}

// 方法2：选择地址
selectAddress(addressId) {
  const address = this.data.addressList.find(item => item.id === addressId);
  this.setData({ selectedAddress: address });
  wx.navigateBack();
}
```

### 5. 编辑地址

```javascript
updateAddress(addressId, formData) {
  wx.request({
    url: `https://api.example.com/api/miniprogram/miniprogram/addresses/${addressId}/`,
    method: "PATCH",
    header: {
      Authorization: "Bearer " + wx.getStorageSync("token"),
      "Content-Type": "application/json",
    },
    data: formData,
    success: (res) => {
      if (res.data.success) {
        wx.showToast({ title: "更新成功", icon: "success" });
        wx.navigateBack();
      }
    },
  });
}
```

### 6. 删除地址

```javascript
deleteAddress(addressId) {
  wx.showModal({
    title: "提示",
    content: "确定要删除这个地址吗？",
    success: (res) => {
      if (res.confirm) {
        wx.request({
          url: `https://api.example.com/api/miniprogram/miniprogram/addresses/${addressId}/`,
          method: "DELETE",
          header: {
            Authorization: "Bearer " + wx.getStorageSync("token"),
          },
          success: (res) => {
            wx.showToast({ title: "删除成功", icon: "success" });
            // 刷新地址列表
            this.getAddressList();
          },
        });
      }
    },
  });
}
```

---

## 📊 数据字段说明

### 地址对象字段

| 字段            | 类型   | 说明                  |
| --------------- | ------ | --------------------- |
| `id`            | number | 地址 ID               |
| `userId`        | number | 用户 ID               |
| `userNickname`  | string | 用户昵称              |
| `contactName`   | string | 收货人姓名            |
| `contactPhone`  | string | 收货人手机            |
| `province`      | string | 省份                  |
| `city`          | string | 城市                  |
| `district`      | string | 区/县                 |
| `addressDetail` | string | 详细地址              |
| `postalCode`    | string | 邮政编码              |
| `tag`           | string | 地址标签（家/公司等） |
| `isDefault`     | number | 是否默认地址 (0/1)    |
| `fullAddress`   | string | 完整地址（自动拼接）  |
| `isActive`      | number | 是否启用 (0/1)        |
| `createdAt`     | string | 创建时间（ISO 8601）  |
| `updatedAt`     | string | 更新时间（ISO 8601）  |

---

## ⚠️ 注意事项

### 地址数量限制

- ✅ 每个用户最多 **10 个地址**
- ✅ 创建时自动验证
- ✅ 达到限制时返回错误

### 默认地址逻辑

- ✅ 每个用户只能有 **1 个默认地址**
- ✅ 第一个地址自动设为默认
- ✅ 设置默认地址时自动取消其他默认
- ✅ 删除默认地址后自动设置下一个为默认

### 权限控制

- ✅ 只能操作自己的地址
- ✅ 自动过滤，无法访问他人地址
- ✅ 所有操作都有权限验证

### 数据验证

- ✅ 手机号格式验证：`^1[3-9]\d{9}$`
- ✅ 所有必填字段验证
- ✅ 字段长度限制

### 响应格式

- ✅ 统一格式：`{code, success, message, data}`
- ✅ 成功：`success: true`, 包含 `data`
- ✅ 失败：`success: false`, `data: null`
- ✅ 列表不分页，返回所有地址

---

## 🎨 UI/UX 建议

### 地址列表页面

```javascript
// 推荐布局
- 顶部：添加新地址按钮
- 列表：
  - 标签（家/公司/学校）
  - 联系人 + 手机号
  - 完整地址
  - 默认标记
  - 操作按钮（编辑/删除/设为默认）
- 底部：地址数量提示（3/10）
```

### 地址选择页面（下单时）

```javascript
// 推荐交互
-高亮显示默认地址 - 点击选择地址 - 选中后自动返回 - 快速编辑按钮;
```

### 错误处理

```javascript
// 建议的错误提示
- 地址数量已达上限 → 提示删除不常用地址
- 网络错误 → 提示重试
- 权限错误 → 重新登录
```

---

## 📝 最佳实践

1. **缓存默认地址**：下单时使用本地缓存避免重复请求
2. **实时同步**：创建/更新/删除后立即刷新列表
3. **加载状态**：显示 loading 提升用户体验
4. **错误处理**：友好的错误提示
5. **表单验证**：前端验证 + 后端验证
6. **地址限制提示**：接近 10 个时提醒用户

---

> 📌 **提示**: 所有 API 参数和响应字段均使用小驼峰命名（camelCase），布尔值使用 0/1 格式
