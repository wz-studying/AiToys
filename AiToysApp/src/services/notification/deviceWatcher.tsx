/**
 * DeviceWatcher
 *
 * 周期轮询设备状态并写入 useDeviceStore。
 * 低电 / 离线通知的触发统一由 useDeviceStore.setDeviceStatus 内部边沿检测负责，
 * 此组件不直接调用 notifier，避免重复触发。
 *
 * 触发时机：挂在根 layout 内（与 NotificationHost 一样）。
 * 频率：2 分钟（生产可调）；低电阈值：20%（由 store 内部判定）。
 *
 * 注意：当前 useDeviceStore 没有电池 / 在线状态字段，因此 watcher 用内存标记 + mock 数据，
 * 仅在通知 SDK 可用或 Web 模拟环境下测试。
 */

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useDeviceStore } from '@/store/useDeviceStore';
import { isAvailable } from '@/services/notification/notificationService';

const POLL_INTERVAL_MS = 2 * 60 * 1000; // 2 分钟
// mock 用：Web / 无 SDK 时不真正轮询，但每 30s 模拟一个电量下降来验证整条链路
const MOCK_TICK_MS = 30 * 1000;

export function DeviceWatcher() {
  // mock 状态（仅无 SDK 时使用）
  const mockBatteryRef = useRef<number>(100);
  const mockOnlineRef = useRef<boolean>(true);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      try {
        if (isAvailable) {
          // 真实设备：尝试从 useDeviceStore 取电量
          const device = useDeviceStore.getState().currentDevice as any;
          const battery: number | undefined = device?.battery ?? device?.batteryLevel;
          const online: boolean | undefined = device?.online ?? device?.isConnected;
          if (typeof battery === 'number') {
            writeBattery(battery);
          }
          if (typeof online === 'boolean') {
            writeOnline(online);
          }
        } else {
          // mock：电池每 tick -5%，第 N 次随机掉线一次
          mockBatteryRef.current = Math.max(5, mockBatteryRef.current - 5);
          writeBattery(mockBatteryRef.current);
          if (mockBatteryRef.current % 30 === 10) {
            mockOnlineRef.current = false;
          } else if (mockBatteryRef.current % 30 === 0) {
            mockOnlineRef.current = true;
          }
          writeOnline(mockOnlineRef.current);
        }
      } catch (_e) {
        // ignore
      }
    };

    const writeBattery = (battery: number) => {
      // 写入 store，通知触发由 store 内边沿检测负责
      useDeviceStore.getState().setDeviceStatus({ battery });
    };

    const writeOnline = (online: boolean) => {
      // 写入 store，通知触发由 store 内边沿检测负责
      useDeviceStore.getState().setDeviceStatus({ isOnline: online });
    };

    // 启动定时
    timer = setInterval(tick, isAvailable ? POLL_INTERVAL_MS : MOCK_TICK_MS);

    // AppState 回到前台时立即 tick 一次
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });

    return () => {
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, []);

  return null;
}
