/**
 * API服务统一导出
 */

export { default as AuthApi } from "./auth.js";
export { default as ProductsApi, productsApi } from "./products.js";
export { default as StoresApi, storesApi } from "./stores.js";
export { PolicyApi } from "./policies.js";
// AddressApi 只在子包中使用，不在此导出以避免主包包含未使用的代码
// export { AddressApi } from "./address.js";
export { default as ResourcesApi, resourcesApi } from "./resources.js";
export { default as CartApi, cartApi } from "./cart.js";
export { default as OrdersApi, ordersApi } from "./orders.js";
export { default as PaymentsApi, paymentsApi } from "./payments.js";
export { default as RefundsApi, refundsApi } from "./refunds.js";
export * as CheckinApi from "./checkin.js";
export * as PointsApi from "./points.js";

// 导出核心请求服务
export { default as request } from "../request.js";
