
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1';
// 单次请求超时（毫秒）
export const API_TIMEOUT = Number(process.env.EXPO_PUBLIC_API_TIMEOUT ?? 30000);

// 关于页与页脚使用的外部链接
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
export const WEBSITE_URL = process.env.EXPO_PUBLIC_WEBSITE_URL ?? '';

// 联系信息
export const COMPANY_NAME = process.env.EXPO_PUBLIC_COMPANY_NAME ?? 'AiToys 智能陪伴团队';
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';
export const SUPPORT_PHONE = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? '';
