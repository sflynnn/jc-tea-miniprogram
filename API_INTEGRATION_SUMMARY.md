# 地址管理接口接入总结

## ✅ 完成内容

### 1. API 接口更新 (`services/api/address.ts`)

#### 更新的数据类型
- ✅ `AddressInfo` - 使用小驼峰命名，匹配后端接口
  - `contactName` - 联系人姓名
  - `contactPhone` - 联系人手机
  - `addressDetail` - 详细地址
  - `isDefault` - 是否默认 (0/1)
  - 移除了 `gender` 字段

#### 实现的接口方法
1. ✅ `getAddressList()` - 获取我的地址列表
2. ✅ `createAddress()` - 创建地址
3. ✅ `getAddressDetail()` - 获取地址详情
4. ✅ `updateAddress()` - 更新地址
5. ✅ `deleteAddress()` - 删除地址
6. ✅ `getDefaultAddress()` - 获取默认地址
7. ✅ `setDefaultAddress()` - 设置默认地址
8. ✅ `getAddressCount()` - 获取地址数量统计

### 2. API 配置更新 (`config/api.ts`)

- ✅ 更新响应码为数字类型 (200, 400, 401等)
- ✅ 匹配后端返回的 HTTP 状态码

### 3. 地址列表页面 (`pages/address-list/`)

#### TypeScript 更新
- ✅ 使用真实接口替换mock数据
- ✅ 更新字段名为小驼峰格式
- ✅ 添加地址数量限制检查 (最多10个)
- ✅ 删除性别相关逻辑
- ✅ 使用 `isDefault: 0/1` 格式

#### WXML 更新
- ✅ `item.name` → `item.contactName`
- ✅ `item.phone` → `item.contactPhone`
- ✅ 移除性别显示
- ✅ `isDefault` 布尔值改为数字判断 (`=== 1`)

### 4. 地址编辑页面 (`pages/address-edit/`)

#### TypeScript 更新
- ✅ 表单数据结构更新为小驼峰
  - `name` → `contactName`
  - `phone` → `contactPhone`
  - `detail` → `addressDetail`
  - `isDefault: boolean` → `isDefault: number (0/1)`
- ✅ 移除性别字段和相关逻辑
- ✅ 标签选项改为中文 ("公司"、"家"、"学校")
- ✅ 更新微信地址解析逻辑
- ✅ 更新地图选点数据接收逻辑
- ✅ 更新表单验证逻辑
- ✅ 更新保存/更新接口调用

#### WXML 更新
- ✅ 移除性别选择UI
- ✅ 更新表单字段绑定为小驼峰命名
- ✅ Switch组件使用 `isDefault === 1` 判断

#### SCSS 更新
- ✅ 删除性别选项相关样式
- ✅ 修复微信导入按钮颜色

## 📋 接口映射表

| 前端方法 | HTTP 方法 | 后端路径 | 说明 |
|---------|-----------|---------|------|
| `getAddressList()` | GET | `/api/miniprogram/miniprogram/addresses/` | 获取地址列表 |
| `createAddress()` | POST | `/api/miniprogram/miniprogram/addresses/` | 创建地址 |
| `getAddressDetail()` | GET | `/api/miniprogram/miniprogram/addresses/{id}/` | 获取详情 |
| `updateAddress()` | PUT | `/api/miniprogram/miniprogram/addresses/{id}/` | 更新地址 |
| `deleteAddress()` | DELETE | `/api/miniprogram/miniprogram/addresses/{id}/` | 删除地址 |
| `getDefaultAddress()` | GET | `/api/miniprogram/miniprogram/addresses/default/` | 获取默认地址 |
| `setDefaultAddress()` | POST | `/api/miniprogram/miniprogram/addresses/{id}/set-default/` | 设置默认 |
| `getAddressCount()` | GET | `/api/miniprogram/miniprogram/addresses/count/` | 地址统计 |

## 📊 数据字段对照表

### 后端 → 前端字段映射

| 后端字段 (小驼峰) | 类型 | 前端使用 | 说明 |
|------------------|------|----------|------|
| `id` | number | `item.id` | 地址ID |
| `contactName` | string | `formData.contactName` | 联系人姓名 |
| `contactPhone` | string | `formData.contactPhone` | 联系人手机 |
| `province` | string | `formData.province` | 省份 |
| `city` | string | `formData.city` | 城市 |
| `district` | string | `formData.district` | 区/县 |
| `addressDetail` | string | `formData.addressDetail` | 详细地址 |
| `postalCode` | string | `formData.postalCode` | 邮政编码 |
| `tag` | string | `formData.tag` | 地址标签 |
| `isDefault` | number (0/1) | `formData.isDefault` | 是否默认 |
| `fullAddress` | string | `item.fullAddress` | 完整地址(只读) |
| `isActive` | number (0/1) | `item.isActive` | 是否启用(只读) |
| `createdAt` | string | `item.createdAt` | 创建时间(只读) |
| `updatedAt` | string | `item.updatedAt` | 更新时间(只读) |

## ⚠️ 重要变更说明

### 1. 字段命名变更
- **前**: 使用下划线或简写 (`name`, `phone`, `detail`)
- **后**: 使用小驼峰全称 (`contactName`, `contactPhone`, `addressDetail`)

### 2. 布尔值格式变更
- **前**: `isDefault: boolean` (true/false)
- **后**: `isDefault: number` (0/1)

### 3. 移除性别字段
- **前**: 有性别选择UI和 `gender` 字段
- **后**: 完全移除，不再需要性别信息

### 4. 标签格式变更
- **前**: 英文标识 (`home`, `company`, `other`)
- **后**: 中文标签 ("公司", "家", "学校")

### 5. ID类型变更
- **前**: `id: string`
- **后**: `id: number`

### 6. 响应码变更
- **前**: `code: "0000"` (字符串)
- **后**: `code: 200` (数字)

## 🎯 功能特性

### 地址列表页
- ✅ 显示所有地址（无分页）
- ✅ 默认地址标记
- ✅ 编辑/删除/设为默认操作
- ✅ 地址数量限制提示 (最多10个)
- ✅ 按默认地址和创建时间排序

### 地址编辑页
- ✅ 新建/编辑地址
- ✅ 微信地址导入
- ✅ 地图选点功能
- ✅ 表单验证
- ✅ 默认地址开关
- ✅ 地址标签选择

## 🔐 认证说明

- **认证方式**: MiniProgramJWTAuthentication
- **Token位置**: Header `Authorization: Bearer <token>`
- **自动添加**: 在 `request.ts` 的拦截器中自动添加
- **权限控制**: 后端自动过滤，只能操作自己的地址

## 📝 使用示例

### 获取地址列表
```typescript
const response = await AddressApi.getAddressList({ 
  ordering: "-isDefault,-createdAt" 
});
if (response.code === 200) {
  const { addresses, total, maxCount } = response.data;
  // 处理地址列表
}
```

### 创建地址
```typescript
const response = await AddressApi.createAddress({
  contactName: "张三",
  contactPhone: "13800138000",
  province: "广东省",
  city: "深圳市",
  district: "南山区",
  addressDetail: "科技园24号楼204",
  postalCode: "518000",
  tag: "公司",
  isDefault: 1
});
```

### 设置默认地址
```typescript
const response = await AddressApi.setDefaultAddress(addressId);
if (response.code === 200) {
  // 设置成功，重新加载列表
}
```

## 🐛 已知问题 & 注意事项

1. **地图选点功能** 需要配置腾讯地图 API Key
   - 查看 `TENCENT_MAP_SETUP.md` 配置指南

2. **域名白名单** 需要在微信小程序后台配置
   - `https://apis.map.qq.com` (腾讯地图API)
   - 后端API域名

3. **微信地址导入** 需要用户授权
   - 首次使用会弹出授权请求
   - 已在 `app.json` 中配置权限说明

4. **响应拦截器** 已更新为数字状态码
   - 确保后端返回 `code: 200` 而不是 `code: "0000"`

## ✅ 测试建议

### 地址列表
- [ ] 验证地址列表能正常加载
- [ ] 验证默认地址显示正确
- [ ] 验证编辑按钮跳转正确
- [ ] 验证删除功能正常
- [ ] 验证设为默认功能正常
- [ ] 验证地址数量限制（10个）

### 地址编辑
- [ ] 验证新建地址功能
- [ ] 验证编辑地址功能
- [ ] 验证表单验证规则
- [ ] 验证微信地址导入
- [ ] 验证地图选点功能
- [ ] 验证默认地址开关
- [ ] 验证保存后返回列表

## 📚 相关文档

- [后端接口文档](./miniprogram/pages/address-list/USER_ADDRESS_MINIPROGRAM_API.md)
- [腾讯地图配置](./TENCENT_MAP_SETUP.md)
- [架构规范](./CLAUDE.md)

---

✨ **接入完成时间**: 2024-01-01
👤 **接入人员**: AI Assistant
📝 **文档版本**: v1.0

