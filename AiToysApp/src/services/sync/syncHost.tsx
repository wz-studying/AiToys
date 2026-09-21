/**
 * SyncHost 同步引擎
 *
 * 职责：
 *   1. App 启动时连接 WebSocket
 *   2. 接收推送事件 → 更新对应 Store
 *   3. 监听 AppState → 前台时主动拉取一次 + 重连
 *   4. 监听网络恢复 → 立即重连
 *   5. 暴露 on('habit:completed', ...) 给业务方订阅
 *
 * 必须在根 layout 挂载一次：<SyncHost />
 */

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { getSyncClient } from './syncClient';
import { useSyncStore } from '@/store/useSyncStore';
import { useDeviceStore } from '@/store/useDeviceStore';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { useChildStore } from '@/store/useChildStore';
import { useAuthStore } from '@/store/useAuthStore';
import {
  notifyDeviceLowBattery,
  notifyDeviceOffline,
  notifyMedalUnlocked,
  notifyHabitCompleted,
  notifyFunnyQuote,
} from '@/services/notification/notifiers';
import { toast } from '@/store/useToastStore';
import { haptic } from '@/utils/hapticUtils';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { eventBus, HabitEvents } from '@/utils/eventBusUtils';

export function SyncHost() {
  const { isOnline } = useNetworkStatus();
  const lastOnline = useRef(isOnline);

  // 1. 连接 WebSocket + 监听事件
  useEffect(() => {
    const client = getSyncClient();

    // ============ 状态变化 ============
    const offStatus = client.onStatus((status) => {
      const { setStatus } = useSyncStore.getState();
      if (status === 'connected') setStatus('success');
      else if (status === 'reconnecting' || status === 'connecting') setStatus('syncing');
      else if (status === 'failed' || status === 'closed') setStatus('failed');
    });

    // ============ 设备状态变化 ============
    const offDevice = client.on('device:status', (event) => {
      const p = event.payload || {};
      const isOnline = p.status === 'online';
      const cur = useDeviceStore.getState();
      const prevOnline = cur.currentDevice?.isOnline === 1;
      cur.setDeviceStatus({ isOnline, battery: cur.currentDevice?.battery });
      // ===== 任务规范：推送真实通知（边沿：在线 → 离线）=====
      if (prevOnline && !isOnline) {
        void notifyDeviceOffline();
      }
    });

    const offBattery = client.on('device:battery', (event) => {
      const p = event.payload || {};
      const battery = typeof p.battery === 'number' ? p.battery : 0;
      const cur = useDeviceStore.getState();
      const prevBattery = cur.currentDevice?.battery;
      cur.setDeviceStatus({ battery });
      // ===== 任务规范：推送真实通知 =====
      // 边沿检测：仅在"刚跨过低电阈值"时通知，避免重复
      if (
        typeof prevBattery === 'number' &&
        prevBattery > 20 &&
        battery <= 20
      ) {
        void notifyDeviceLowBattery({ battery });
      }
      if (battery <= 20) {
        toast.warning('设备电量低', `电量仅剩 ${battery}%`);
        haptic.warning();
      }
    });

    const offActivity = client.on('device:activity', (event) => {
      const p = event.payload || {};
      const activity = typeof p.activity === 'string' ? p.activity : '';
      if (activity) {
        useDeviceStore.getState().setDeviceActivity(activity);
        // ===== 任务规范：记录"小智主动沟通日志" =====
        // 只在主动型动作（问候/聊天/讲故事等）入库；待机/睡眠不计入
        const childId = useChildStore.getState().currentChild?.id;
        if (childId != null) {
          useActivityLogStore.getState().record(childId, activity);
        }
      }
      if (__DEV__) console.log('[sync] device activity:', activity);
    });

    // ============ 习惯完成 ============
    const offHabitCompleted = client.on('habit:completed', (event) => {
      const p = event.payload || {};
      // 1) 刷新习惯数据
      useSyncStore.getState().refreshHabits();
      // 2) 触发庆典事件
      eventBus.emit(HabitEvents.COMPLETED, {
        habitName: p.habitName,
        habitIcon: p.habitIcon,
        childName: p.childName,
        points: p.points,
        streak: p.streak,
      });
      // 3) Toast 提示
      toast.success('🎉 习惯已完成', `${p.childName || '孩子'} 完成了「${p.habitName}」`);
      haptic.success();
      // 4) ===== 任务规范：推送真实通知 =====
      if (p.habitId && p.habitName) {
        void notifyHabitCompleted({
          habitId: String(p.habitId),
          habitName: p.habitName,
          habitIcon: p.habitIcon,
          childName: p.childName || '孩子',
          points: p.points,
          streak: p.streak,
        });
      }
    });

    const offHabitCreated = client.on('habit:created', () => {
      useSyncStore.getState().refreshHabits();
    });

    const offHabitUpdated = client.on('habit:updated', () => {
      useSyncStore.getState().refreshHabits();
    });

    const offHabitDeleted = client.on('habit:deleted', () => {
      useSyncStore.getState().refreshHabits();
    });

    // ============ 对话/勋章 ============
    const offDialogue = client.on('dialogue:new', () => {
      useSyncStore.getState().refreshDialogues();
    });

    const offMedal = client.on('medal:unlocked', (event) => {
      const p = event.payload || {};
      toast.success('🏆 获得勋章', p.reason || '解锁新勋章');
      haptic.success();
      useSyncStore.getState().refreshHabits();
      // ===== 任务规范：推送真实通知 =====
      const childName = useChildStore.getState().currentChild?.name;
      void notifyMedalUnlocked({
        medalId: p.medalId ?? '',
        medalName: p.reason || '新勋章',
        childName: childName || '孩子',
      });
    });

    const offPoints = client.on('points:changed', () => {
      // 积分变动可触发刷新
      if (__DEV__) console.log('[sync] points changed');
    });

    // ============ 启动连接 ============
    if (useAuthStore.getState().isLoggedIn) {
      client.connect();
      // 启动时拉一次
      useSyncStore.getState().refreshAll();
    }

    return () => {
      offStatus();
      offDevice();
      offBattery();
      offActivity();
      offHabitCompleted();
      offHabitCreated();
      offHabitUpdated();
      offHabitDeleted();
      offDialogue();
      offMedal();
      offPoints();
      // 不 disconnect，因为 SyncClient 是全局单例
    };
  }, []);

  // 2. AppState 监听：前台时主动刷新 + 尝试重连
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const client = getSyncClient();
      if (state === 'active') {
        // 重新连接（如断线）
        client.forceReconnect();
        // 主动拉取最新
        useSyncStore.getState().refreshAll();
      }
    });
    return () => sub.remove();
  }, []);

  // 3. 网络恢复 → 立即重连 + 刷新
  useEffect(() => {
    if (isOnline && !lastOnline.current) {
      // 离线 → 在线
      const client = getSyncClient();
      client.forceReconnect();
      useSyncStore.getState().refreshAll();
    } else if (!isOnline && lastOnline.current) {
      // 在线 → 离线
      useSyncStore.setState({ status: 'offline' });
    }
    lastOnline.current = isOnline;
  }, [isOnline]);

  return null;
}
