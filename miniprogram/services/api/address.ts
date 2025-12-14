/**
 * 地址相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 地址数据类型（与后端接口一致，使用小驼峰命名）
export interface AddressInfo {
  id: number;
  userId: number;
  userNickname?: string;
  contactName: string; // 联系人姓名
  contactPhone: string; // 联系人手机
  province: string; // 省份
  city: string; // 城市
  district: string; // 区/县
  areaCode?: string; // 6位行政区划码（例如：330106）
  addressDetail: string; // 详细地址
  postalCode?: string; // 邮政编码
  tag?: string; // 地址标签
  isDefault: number; // 是否默认 (0/1)
  fullAddress?: string; // 完整地址
  isActive: number; // 是否启用 (0/1)
  createdAt: string;
  updatedAt: string;
}

// 地址列表响应
export interface AddressListResponse {
  addresses: AddressInfo[];
  total: number;
  maxCount: number;
}

// 新建地址请求数据
export interface CreateAddressRequest {
  contactName: string;
  contactPhone: string;
  province: string;
  city: string;
  district: string;
  areaCode?: string; // 6位行政区划码（可选）
  addressDetail: string;
  postalCode?: string;
  tag?: string;
  isDefault?: number; // 0 或 1
}

// 更新地址请求数据
export interface UpdateAddressRequest {
  id: number;
  contactName?: string;
  contactPhone?: string;
  province?: string;
  city?: string;
  district?: string;
  areaCode?: string; // 6位行政区划码（可选）
  addressDetail?: string;
  postalCode?: string;
  tag?: string;
  isDefault?: number; // 0 或 1
}

// 微信地址信息
export interface WechatAddressInfo {
  userName: string;
  postalCode: string;
  provinceName: string;
  cityName: string;
  countyName: string;
  detailInfo: string;
  nationalCode: string;
  telNumber: string;
}

export class AddressApi {
  private static readonly BASE_PATH = "/miniprogram/app/addresses";

  /**
   * 1. 获取我的地址列表
   * GET /api/miniprogram/app/addresses/
   */
  static async getAddressList(params?: {
    ordering?: string;
  }): Promise<ApiResponse<AddressListResponse>> {
    return request.get<AddressListResponse>(`${this.BASE_PATH}/`, params);
  }

  /**
   * 2. 创建地址
   * POST /api/miniprogram/app/addresses/
   */
  static async createAddress(data: CreateAddressRequest): Promise<ApiResponse<AddressInfo>> {
    return request.post<AddressInfo>(`${this.BASE_PATH}/`, data);
  }

  /**
   * 3. 获取地址详情
   * GET /api/miniprogram/app/addresses/{id}/
   */
  static async getAddressDetail(id: number): Promise<ApiResponse<AddressInfo>> {
    return request.get<AddressInfo>(`${this.BASE_PATH}/${id}/`);
  }

  /**
   * 4. 更新地址（部分更新，包括设置默认地址）
   * PATCH /api/miniprogram/app/addresses/{id}/
   */
  static async updateAddress(data: UpdateAddressRequest): Promise<ApiResponse<AddressInfo>> {
    const { id, ...updateData } = data;
    return request.patch<AddressInfo>(`${this.BASE_PATH}/${id}/`, updateData);
  }

  /**
   * 5. 删除地址
   * DELETE /api/miniprogram/app/addresses/{id}/
   */
  static async deleteAddress(id: number): Promise<ApiResponse<null>> {
    return request.delete<null>(`${this.BASE_PATH}/${id}/`);
  }

  /**
   * 6. 获取默认地址
   * GET /api/miniprogram/app/addresses/default/
   */
  static async getDefaultAddress(): Promise<ApiResponse<AddressInfo>> {
    return request.get<AddressInfo>(`${this.BASE_PATH}/default/`);
  }

  /**
   * 解析微信地址信息
   */
  static parseWechatAddress(wechatAddress: WechatAddressInfo): Partial<CreateAddressRequest> {
    return {
      contactName: wechatAddress.userName,
      contactPhone: wechatAddress.telNumber,
      province: wechatAddress.provinceName,
      city: wechatAddress.cityName,
      district: wechatAddress.countyName,
      areaCode: wechatAddress.nationalCode?.substring(0, 6), // 提取前6位作为区域码
      addressDetail: wechatAddress.detailInfo,
      postalCode: wechatAddress.postalCode,
      tag: "家", // 默认标签
      isDefault: 0, // 默认非默认地址
    };
  }

  /**
   * 校验地址数据（包括areaCode）
   */
  static validateAddressData(data: Partial<CreateAddressRequest | UpdateAddressRequest>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // 校验areaCode（如果提供）
    if (data.areaCode) {
      if (!/^\d{6}$/.test(data.areaCode)) {
        errors.push("区域码必须是6位数字");
      }
      if (data.areaCode.startsWith("0")) {
        errors.push("区域码不能以0开头");
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
