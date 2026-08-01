/**
 * WebSocket 客户端
 *
 * 特性：
 *   - 自动重连（指数退避：1s → 2s → 4s → ... → 30s）
 *   - 网络恢复时立即重连
 *   - 心跳（ping/pong，30s 间隔）
 *   - 断线期间事件缓冲（最多 100 条），重连后 flush
 *   - 消息分发到本地监听器
 *   - 未安装 socket.io 时降级到 setInterval 轮询
 *
 * 用法：
 *   const client = getSyncClient();
 *   client.connect();
 *   client.on('device:status', (event) => { ... });
 *   client.send({ type: 'ping' });
 *   client.disconnect();
 */

import { Platform } from 'react-native';
import { API_BASE_URL } from '@/api/client';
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
      // Web 平台：第一次失败就放弃 WS（后端通常不提供 WS 端点）
      // 移动端：默认 3 次
      giveUpAfterFailures:
        options.giveUpAfterFailures ?? (Platform.OS === 'web' ? 1 : 3),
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

    // 已被永久禁用 → 仅启动轮询
    if (this.wsDisabled) {
      this.startPolling();
      return;
    }

    // 已在连接 / 已连接 → 不重复创建 ws，避免资源泄漏 & 日志刷屏
    if (this.ws && (this.ws.readyState === 0 /* CONNECTING */ || this.ws.readyState === 1 /* OPEN */)) {
      return;
    }

    this.setStatus('connecting');

    // 平台不支持 WebSocket 或被禁用 → 退化到轮询
    if (typeof WebSocketImpl !== 'function') {
      console.log('[sync] WebSocket unavailable, fallback to polling');
      this.startPolling();
      return;
    }

    try {
      this.ws = new WebSocketImpl(this.url);
    } catch (err) {
      console.warn('[sync] ws construct failed, fallback to polling:', err);
      this.startPolling();
      return;
    }

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.consecutiveFailures = 0;
      this.setStatus('connected');
      this.stopPolling();
      this.flushBuffer();
      this.startHeartbeat();
    };

    this.ws.onmessage = (msg: any) => {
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

    this.ws.onerror = () => {
      // 静默：不打 console（浏览器/React Native 自身会打）
    };

    this.ws.onclose = (ev: any) => {
      this.stopHeartbeat();
      this.ws = null;
      if (this.destroyed) return;

      // 仅在"非正常关闭"时计入失败次数（避免后端主动 close 时的误判）
      // React Native 上 code 1006 通常表示连接失败（DNS/握手/拒绝）
      const wasAbnormal = !ev || ev.code === 1006 || ev.code === 1001;
      if (wasAbnormal) {
        this.consecutiveFailures += 1;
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
    // 节流：30 秒内不重复强制重连，避免外部多次 useEffect 触发造成刷屏
    const now = Date.now();
    if (now - this.lastForceReconnectAt < 30000 && !this.wsDisabled) {
      return;
    }
    this.lastForceReconnectAt = now;

    // 不再无条件重置 wsDisabled，避免被外部反复触发 WS 重连导致刷屏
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

  private async pollOnce() {
    try {
      // 调用业务接口拉取最新设备状态，失败时静默
      const mod = require('@/api/device');
      const devices = await mod.deviceApi.getDevices().catch(() => null);
      if (devices?.items?.length) {
        const d = devices.items[0];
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