/**
 * 全局事件总线
 *
 * 极简实现：发布/订阅 + 自动清理 listener。
 * 用于解耦跨页面 / 跨组件的通知（习惯完成、设备状态变更等）。
 *
 * 用法：
 *   import { eventBus } from '@/utils/eventBus';
 *   eventBus.emit('habit:completed', { habitName, childName });
 *   eventBus.on('habit:completed', (payload) => { ... });
 *   eventBus.off('habit:completed', handler);
 */

type Listener = (payload?: any) => void;

class EventBus {
  private listeners = new Map<string, Set<Listener>>();

  emit(event: string, payload?: any) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach(listener => {
      try {
        listener(payload);
      } catch (err) {
        if (__DEV__) {
          console.warn(`[eventBus] listener error for "${event}":`, err);
        }
      }
    });
  }

  on(event: string, listener: Listener) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
    // 返回取消订阅函数
    return () => this.off(event, listener);
  }

  off(event: string, listener: Listener) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) this.listeners.delete(event);
  }

  removeAll(event?: string) {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

// ============ 预定义事件名 ============
export const HabitEvents = {
  COMPLETED: 'habit:completed',
} as const;

export const DeviceEvents = {
  STATUS_CHANGED: 'device:statusChanged',
  ALERT: 'device:alert',
} as const;

// 习惯完成事件 payload
export interface HabitCompletedPayload {
  habitName: string;
  habitIcon?: string;
  childName: string;
  finishedAt?: string;
  points?: number;
  streak?: number;
}

export const eventBus = new EventBus();
export default eventBus;
