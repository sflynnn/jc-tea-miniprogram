/**
 * 购物车相关API服务
 * 基于 Apifox 接口文档实现
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// ==================== 类型定义 ====================

// 购物车商品信息
export interface CartProduct {
  id: number;
  name: string;
  primaryImage: string;
  isActive: number; // 0或1
}

// 购物车规格信息
export interface CartSpecification {
  id: number;
  specName: string;
  weight: string;
  salePrice: number;
  marketPrice: number;
  availableStock: number;
  isActive: number; // 0或1
}

// 购物车项详情
export interface CartItemDetail {
  id: number;
  specificationId: number;
  quantity: number;
  product: CartProduct;
  specification: CartSpecification;
  subtotal: number; // 小计金额
  status: 'normal' | 'out_of_stock' | 'off_shelf' | 'spec_inactive'; // 状态
}

// 购物车列表响应
export interface CartListResponse {
  list: CartItemDetail[];
  total: number; // 购物车项总数
  totalItems: number; // 商品总件数
  totalAmount: number; // 有效商品总金额
  invalidCount: number; // 失效商品数
}

// 添加商品到购物车请求
export interface CartItemCreate {
  specificationId: number; // 商品规格ID
  quantity: number; // 数量（1-99）
}

// 修改购物车数量请求
export interface CartItemUpdate {
  quantity: number; // 数量（0-99，0表示删除）
}

// ==================== API 服务类 ====================

class CartApi {
  private readonly BASE_PATH = '/cart/app';

  /**
   * 获取购物车列表
   * GET /api/cart/app/items/
   */
  public async getCartItems(): Promise<ApiResponse<CartListResponse>> {
    return request.get<CartListResponse>(
      `${this.BASE_PATH}/items/`,
      undefined,
      {
        useCache: false, // 购物车数据不缓存
        showLoading: true,
      }
    );
  }

  /**
   * 添加商品到购物车
   * POST /api/cart/app/items/
   * @param data 购物车项创建数据
   */
  public async addToCart(data: CartItemCreate): Promise<ApiResponse<CartItemDetail>> {
    return request.post<CartItemDetail>(
      `${this.BASE_PATH}/items/`,
      data,
      {
        showLoading: true,
        showError: false, // 不自动显示错误，由调用方处理
      }
    );
  }

  /**
   * 修改购物车数量
   * PATCH /api/cart/app/items/{id}/
   * @param id 购物车项ID
   * @param data 购物车项更新数据
   */
  public async updateCartItem(id: number, data: CartItemUpdate): Promise<ApiResponse<CartItemDetail>> {
    return request.patch<CartItemDetail>(
      `${this.BASE_PATH}/items/${id}/`,
      data,
      {
        showLoading: false, // 不显示loading，避免频繁操作时闪烁
        showError: false, // 不自动显示错误，由调用方处理
      }
    );
  }

  /**
   * 删除购物车商品
   * DELETE /api/cart/app/items/{id}/
   * @param id 购物车项ID
   */
  public async deleteCartItem(id: number): Promise<ApiResponse<null>> {
    return request.delete<null>(
      `${this.BASE_PATH}/items/${id}/`,
      {
        showLoading: true,
        showError: false, // 不自动显示错误，由调用方处理
      }
    );
  }

  /**
   * 清空购物车
   * DELETE /api/cart/app/items/clear/
   */
  public async clearCart(): Promise<ApiResponse<null>> {
    return request.delete<null>(
      `${this.BASE_PATH}/items/clear/`,
      {
        showLoading: true,
        showError: false, // 不自动显示错误，由调用方处理
      }
    );
  }
}

// 导出单例实例
export const cartApi = new CartApi();
export default cartApi;

