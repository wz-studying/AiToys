/**
 * Toast 业务封装
 *
 * 用法：
 *   import { toastActions } from '@/services/toastActions';
 *   toastActions.loginSuccess();
 *   toastActions.checkinCompleted(10);
 *
 * 全部基于 toast.*，并支持打卡场景特殊处理（4s + ⭐+N）。
 */

import { toast } from '@/store/useToastStore';
import { getRandomEncouragement } from './encouragementService';

export const toastActions = {
  /** 登录 */
  loginSuccess: () => toast.success('登录成功', '欢迎回来'),
  loginFailed: (msg?: string) =>
    toast.error('登录失败', msg || '请检查账号密码'),

  /** 注册 */
  registerSuccess: () => toast.success('注册成功', '正在为您登录...'),
  registerFailed: (msg?: string) =>
    toast.error('注册失败', msg || '请稍后重试'),

  /** 设备绑定 */
  deviceBindSuccess: (name?: string) =>
    toast.success('绑定成功', name ? `已绑定 ${name}` : '设备已添加'),
  deviceBindFailed: (msg?: string) =>
    toast.error('绑定失败', msg || '请检查设备是否在线'),

  /** 设备解绑 */
  deviceUnbindSuccess: (name?: string) =>
    toast.success('解绑成功', name ? `${name} 已解绑` : undefined),
  deviceUnbindFailed: (msg?: string) =>
    toast.error('解绑失败', msg || '请稍后重试'),

  /** 编辑档案 */
  profileSaveSuccess: () => toast.success('保存成功', '档案已更新'),
  profileSaveFailed: (msg?: string) =>
    toast.error('保存失败', msg || '请稍后重试'),

  /** 切换儿童 */
  switchChildSuccess: (name?: string) =>
    toast.success('已切换', name ? `当前：${name}` : undefined),
  switchChildFailed: (msg?: string) =>
    toast.error('切换失败', msg || '请稍后重试'),

  /** 打卡完成 — 特殊 Toast：4s + ⭐+N */
  checkinCompleted: async (points: number) => {
    const phrase = await getRandomEncouragement();
    toast.checkin(phrase, points);
  },

  /** 打卡通用错误 */
  checkinFailed: (msg?: string) =>
    toast.error('打卡失败', msg || '请稍后重试'),

  /** 网络异常 */
  networkError: () => toast.error('网络异常', '请检查网络后重试'),
};
