/**
 * 用户认证类型定义
 */

/** 用户角色 */
export type UserRole = 'parent' | 'admin';

/** 用户登录方式 */
export type LoginType = 'password' | 'sms' | 'wechat';

/** 用户基本信息 */
export interface User {
  id: string;
  phone: string;
  nickname: string;
  avatar?: string;
  role: UserRole;
  children: string[]; // 儿童ID列表
  createdAt: string;
  updatedAt: string;
}

/** 登录请求 */
export interface LoginRequest {
  phone: string;
  password: string;
}

/** 登录响应 */
export interface LoginResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

/** 注册请求 */
export interface RegisterRequest {
  phone: string;
  password: string;
  nickname: string;
  smsCode: string;
}

/** 发送验证码请求 */
export interface SendSmsCodeRequest {
  phone: string;
  type: 'register' | 'login' | 'reset_password';
}

/** 重置密码请求 */
export interface ResetPasswordRequest {
  phone: string;
  smsCode: string;
  newPassword: string;
}

/** 更新用户信息请求 */
export interface UpdateUserRequest {
  nickname?: string;
  avatar?: string;
}

/** 刷新Token请求 */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/** 刷新Token响应 */
export interface RefreshTokenResponse {
  token: string;
  expiresIn: number;
}

/** 微信登录请求 */
export interface WechatLoginRequest {
  code: string;
}

/** 获取用户信息响应 */
export interface GetUserInfoResponse {
  user: User;
  childrenCount: number;
  boundDevicesCount: number;
}

/** 退出登录请求 */
export interface LogoutRequest {
  deviceId?: string;
}

/** 验证Token */
export interface ValidateTokenResponse {
  valid: boolean;
  userId?: string;
  expiresAt?: string;
}
