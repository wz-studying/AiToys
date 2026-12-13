
const ENABLE_WS = true;

import { Platform } from 'react-native';
import { API_BASE_URL, apiClient } from '@/api/clientApi';
import { useAuthStore } from '@/store/useAuthStore';
import type { SyncEvent, SyncEventType } from './syncTypes';

// ============ 加载可选依赖 ============
let WebSocketImpl: any = null;
try {
  // 优先使用全局 WebSocket（React Native 内置）
  WebSocketImpl = (globalThis as any).WebSocket || (globalThis as any).window?.WebSocket;
} catch (_e) {
  WebSocketImpl = null;
}

export type SyncStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed' | 'closed';

type Listener = (event: SyncEvent) => void;

interface SyncClientOptions {
  /** 重连退避最大值（ms） */
  maxBackoffMs?: number;
  /** 心跳间隔（ms） */
  heartbeatMs?: number;
  /** 断线期间缓冲最大数 */
  maxBufferSize?: number;
  /** 连续失败 N 次后彻底停用 WebSocket（默认 3）*/
  giveUpAfterFailures?: number;
  /** WebSocket 失败时是否自动降级为轮询（默认 true）*/
  fallbackToPolling?: boolean;
}

export class SyncClient {
  private url: string;
  private ws: WebSocket | null = null;
  private listeners = new Map<SyncEventType | '*', Set<Listener>>();
  private statusListeners = new Set<(status: SyncStatus) => void>();
  private reconnectAttempts = 0;
  private consecutiveFailures = 0;
  private reconnectTimer: any = null;
  private heartbeatTimer: any = null;
  private pollTimer: any = null;
  private buffer: any[] = [];
  private status: SyncStatus = 'idle';
  private options: Required<SyncClientOptions>;
  private destroyed = false;
  private lastPingAt = 0;
  private isPolling = false;
  /** WS 永久放弃标志（连续失败超阈值后置 true）*/
  private wsDisabled = false;
  /** 上次 forceReconnect 时间，用于节流（ms）*/
  private lastForceReconnectAt = 0;

  constructor(url?: string, options: SyncClientOptions = {}) {
    // 构造 WebSocket URL：将 http(s) 替换为 ws(s)
    const baseUrl = url || API_BASE_URL.replace(/^http/, 'ws') + '/sync';
    this.url = baseUrl;
    this.options = {
      maxBackoffMs: options.maxBackoffMs ?? 30000,
      heartbeatMs: options.heartbeatMs ?? 30000,
      maxBufferSize: options.maxBufferSize ?? 100,
      // 任务规范：开发期后端重启较频繁，不能 1 次失败就永久禁用。
      // 统一改为 web 5 次 / 移动端 3 次 后再降级；降级后还会定期探测。
      giveUpAfterFailures:
        options.giveUpAfterFailures ?? (Platform.OS === 'web' ? 5 : 3),
      fallbackToPolling: options.fallbackToPolling ?? true,
    };
  }

  // ============ 状态 ============
  getStatus(): SyncStatus {
    return this.status;
  }

  private setStatus(status: SyncStatus) {
    if (this.status === status) return;
    this.status = status;
    this.statusListeners.forEach((cb) => {
      try { cb(status); } catch (_e) {}
    });
  }

  onStatus(cb: (status: SyncStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  // ============ 监听 ============
  on(type: SyncEventType | '*', listener: Listener): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(listener);
    return () => this.off(type, listener);
  }

  off(type: SyncEventType | '*', listener: Listener) {
    const set = this.listeners.get(type);
    if (set) set.delete(listener);
  }

  private dispatch(event: SyncEvent) {
    // 特定类型 + 通配
    const specific = this.listeners.get(event.type);
    const wildcard = this.listeners.get('*');
    if (specific) {
      specific.forEach((cb) => {
        try { cb(event); } catch (err) { if (__DEV__) console.warn('[sync] listener error', err); }
      });
    }
    if (wildcard) {
      wildcard.forEach((cb) => {
        try { cb(event); } catch (err) { if (__DEV__) console.warn('[sync] listener error', err); }
      });
    }
  }

  // ============ 连接管理 ============
  connect() {
    if (this.destroyed) return;

    // 总开关：WS 禁用 → 直接走轮询，不创建 WebSocket 连接。
    // 避免后端 /api/v1/sync 路由未实现时，浏览器控制台被 1006 刷屏。
    if (!ENABLE_WS) {
      if (this.status !== 'closed') {
        this.setStatus('closed');
      }
      this.startPolling();
      return;
    }

    if (this.wsDisabled) {
      this.startPolling();
      this.scheduleWsRetryProbe();
      return;
    }

    if (this.ws && (this.ws.readyState === 0 /* CONNECTING */ || this.ws.readyState === 1 /* OPEN */)) {
      return;
    }

    this.setStatus('connecting');

    // 平台不支持 WebSocket 或被禁用 → 退化到轮询
    if (typeof WebSocketImpl !== 'function') {
      if (__DEV__) console.log('[sync] WebSocket unavailable, fallback to polling');
      this.startPolling();
      return;
    }

    let ws: any;
    try {
      ws = new WebSocketImpl(this.url);
      this.ws = ws;
    } catch (err) {
      console.warn('[sync] ws construct failed, fallback to polling:', err);
      this.startPolling();
      return;
    }

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.consecutiveFailures = 0;
      this.setStatus('connected');
      this.stopPolling();
      this.flushBuffer();
      this.startHeartbeat();
      // 连接建立后立即上报 userId，注册到后端 Hub
      this.sendSubscribe();
    };

    ws.onmessage = (msg: any) => {
      try {
        const data = typeof msg.data === 'string' ? JSON.parse(msg.data) : msg.data;
        if (data?.type === 'pong') {
          this.lastPingAt = Date.now();
          return;
        }
        // 业务事件分发
        if (data?.type) {
          this.dispatch({
            type: data.type,
            payload: data.payload || data.data || {},
            timestamp: Date.now(),
            source: 'ws',
          });
        }
      } catch (err) {
        if (__DEV__) console.warn('[sync] parse error:', err);
      }
    };

    ws.onerror = () => {
      // 静默：不打 console（浏览器/React Native 自身会打）
    };

    ws.onclose = (ev: any) => {
      this.stopHeartbeat();
      this.ws = null;
      if (this.destroyed) return;

      // 仅在"非正常关闭"时计入失败次数（避免后端主动 close 时的误判）
      // React Native 上 code 1006 通常表示连接失败（DNS/握手/拒绝）
      const wasAbnormal = !ev || ev.code === 1006 || ev.code === 1001;
      if (wasAbnormal) {
        this.consecutiveFailures += 1;
        if (this.consecutiveFailures === 1) {
          console.warn(
            `[sync] WebSocket connect failed (url=${this.url}, code=${ev?.code ?? 'none'}). ` +
            `请确认后端在 ${this.url.replace(/^ws/, 'http').replace(/\/sync$/, '')} 已启动。`,
          );
        }
      }

      // 连续失败过多 → 永久禁用 WS，仅靠轮询
      if (this.consecutiveFailures >= this.options.giveUpAfterFailures) {
        if (!this.wsDisabled) {
          console.warn(
            `[sync] WebSocket disabled after ${this.consecutiveFailures} failures, switching to polling only`,
          );
          this.wsDisabled = true;
          this.setStatus('failed');
          this.startPolling();
          return;
        }
      }

      this.setStatus('reconnecting');
      this.scheduleReconnect();
      // 同时启动轮询作为备份
      this.startPolling();
    };
  }

  disconnect() {
    this.destroyed = true;
    this.stopHeartbeat();
    this.stopPolling();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) {
      try { this.ws.close(); } catch (_e) {}
      this.ws = null;
    }
    this.setStatus('closed');
  }

  // ============ 重连 ============
  private scheduleReconnect() {
    if (this.destroyed) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      this.options.maxBackoffMs,
    );
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  forceReconnect() {
    if (this.destroyed) return;
    if (!ENABLE_WS) {
      this.startPolling();
      return;
    }
    const now = Date.now();
    if (now - this.lastForceReconnectAt < 30000 && !this.wsDisabled) {
      return;
    }
    this.lastForceReconnectAt = now;

    if (this.wsDisabled) {
      // 已永久禁用 → 只确保轮询在跑
      this.startPolling();
      return;
    }
    // 主动重连时清空失败计数，给 WS 一次重试机会
    this.reconnectAttempts = 0;
    this.consecutiveFailures = 0;
    if (this.ws) {
      try { this.ws.close(); } catch (_e) {}
    } else {
      this.connect();
    }
  }

  // 任务规范：WS 被永久禁用后，每 60s 探测一次后端是否恢复。
  // 如果恢复 → 自动重新启用 WS；探测失败 → 继续等待下个探测周期。
  private wsRetryProbeTimer: any = null;
  private scheduleWsRetryProbe() {
    if (this.destroyed) return;
    if (!this.wsDisabled) return;
    if (this.wsRetryProbeTimer) return; // 已有定时器在跑
    this.wsRetryProbeTimer = setTimeout(async () => {
      this.wsRetryProbeTimer = null;
      if (this.destroyed || !this.wsDisabled) return;

      // 用 fetch HEAD 探测后端健康（不依赖 WS）
      const httpBase = this.url.replace(/^ws/, 'http').replace(/\/sync$/, '');
      let recovered = false;
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 3000);
        const resp = await fetch(httpBase + '/health', { method: 'GET', signal: ctrl.signal });
        clearTimeout(t);
        if (resp.ok) recovered = true;
      } catch {
        recovered = false;
      }

      if (recovered) {
        if (__DEV__) console.log('[sync] Backend recovered, re-enabling WebSocket');
        this.wsDisabled = false;
        this.consecutiveFailures = 0;
        this.reconnectAttempts = 0;
        this.connect();
      } else {
        // 下个周期继续探测
        this.scheduleWsRetryProbe();
      }
    }, 60000);
  }

  // ============ 心跳 ============
  private startHeartbeat() {
    this.stopHeartbeat();
    this.lastPingAt = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== 1 /* OPEN */) return;
      // 60s 没收到 pong → 视为断线
      if (Date.now() - this.lastPingAt > this.options.heartbeatMs * 2) {
        try { this.ws.close(); } catch (_e) {}
        return;
      }
      try { this.ws.send(JSON.stringify({ type: 'ping' })); } catch (_e) {}
    }, this.options.heartbeatMs);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }

  // ============ 发送（带缓冲）============
  send(data: any) {
    if (this.ws && this.ws.readyState === 1) {
      try {
        this.ws.send(typeof data === 'string' ? data : JSON.stringify(data));
        return;
      } catch (_e) {}
    }
    // 离线时缓冲
    if (this.buffer.length >= this.options.maxBufferSize) {
      this.buffer.shift();
    }
    this.buffer.push(data);
  }

  // 连接建立后上报 userId，让后端 Hub 注册到对应用户频道
  private sendSubscribe() {
    const { user } = useAuthStore.getState();
    const userId = user?.id;
    if (!userId) return;
    this.send({ type: 'subscribe', payload: { userId } });
    if (__DEV__) console.log('[sync] sent subscribe for userId:', userId);
  }

  private flushBuffer() {
    if (this.buffer.length === 0) return;
    const items = [...this.buffer];
    this.buffer = [];
    items.forEach((item) => this.send(item));
  }

  // ============ 轮询降级 ============
  startPolling(intervalMs = 30000) {
    if (this.isPolling) return;
    this.isPolling = true;
    // 立即拉一次
    this.pollOnce();
    this.pollTimer = setInterval(() => this.pollOnce(), intervalMs);
  }

  stopPolling() {
    this.isPolling = false;
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  /** 上次长轮询序号 */
  private pollLast = 0;

  /**
   * 长轮询服务端事件。返回 true 表示本条通道可用。
   */
  private async pollEvents(): Promise<boolean> {
    const token = useAuthStore.getState().token;
    if (!token) return false;
    try {
      const res = await apiClient.get<{
        events: { seq: number; type: SyncEventType; payload?: Record<string, unknown> }[];
        last: number;
      }>('/sync/poll', { token, last: this.pollLast });
      this.pollLast = res.last;
      (res.events || []).forEach((e: { seq: number; type: SyncEventType; payload?: Record<string, unknown> }) => {
        this.dispatch({
          type: e.type,
          payload: e.payload as any,
          timestamp: Date.now(),
          source: 'poll',
        });
      });
      return true;
    } catch {
      return false;
    }
  }

  private async pollOnce() {
    try {
      const pulled = await this.pollEvents();
      if (pulled) return;

      const { deviceApi } = await import('@/api/deviceApi');
      const devices = await deviceApi.getDevices().catch(() => null);
      if (devices?.data?.list?.length) {
        const d = devices.data.list[0];
        this.dispatch({
          type: 'device:status',
          payload: { deviceId: d.id, deviceName: d.deviceName, status: d.isOnline ? 'online' : 'offline' },
          timestamp: Date.now(),
          source: 'poll',
        });
        if (typeof d.battery === 'number') {
          this.dispatch({
            type: 'device:battery',
            payload: { deviceId: d.id, battery: d.battery },
            timestamp: Date.now(),
            source: 'poll',
          });
        }
      }
    } catch (_e) {
      // 静默
    }
  }
}

// ============ 单例 ============
let _client: SyncClient | null = null;

export function getSyncClient(): SyncClient {
  if (!_client) {
    _client = new SyncClient();
  }
  return _client;
}

export function resetSyncClient() {
  if (_client) {
    _client.disconnect();
    _client = null;
  }
}

export { WebSocketImpl };
export const isWebSocketAvailable = typeof WebSocketImpl === 'function';