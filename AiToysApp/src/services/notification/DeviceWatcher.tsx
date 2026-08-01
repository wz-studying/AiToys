/**
 * DeviceWatcher
 *
 * 周期轮询设备状态，触发本地通知：
 *  - 电量 < 20% → notifyDeviceLowBattery（每个低电阈值只触发一次）
 *  - 设备离线 → notifyDeviceOffline（恢复在线后清标记，下次离线才再次触发）
 *
 * 触发时机：挂在根 layout 内（与 NotificationHost 一样）。
 * 频率：2 分钟（生产可调）；低电阈值：20%。
 *
 * 注意：当前 useDeviceStore 没有电池 / 在线状态字段，因此 watcher 用内存标记 + mock 数据，
 * 仅在通知 SDK 可用或 Web 模拟环境下测试。
 */

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useDeviceStore } from '@/store/useDeviceStore';
import { notifyDeviceLowBattery, notifyDeviceOffline } from '@/services/notification/notifiers';
import { isAvailable } from '@/services/notification/notificationService';

const POLL_INTERVAL_MS = 2 * 60 * 1000; // 2 分钟
const LOW_BATTERY_THRESHOLD = 20;
// mock 用：Web / 无 SDK 时不真正轮询，但每 30s 模拟一个电量下降来验证整条链路
const MOCK_TICK_MS = 30 * 1000;

export function DeviceWatcher() {
  const lastBatteryRef = useRef<number | null>(null);
  const lowBatteryNotifiedRef = useRef<boolean>(false);
  const offlineNotifiedRef = useRef<boolean>(false);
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
            handleBattery(battery);
          }
          if (typeof online === 'boolean') {
            handleOnline(online);
          }
        } else {
          // mock：电池每 tick -5%，第 N 次随机掉线一次
          mockBatteryRef.current = Math.max(5, mockBatteryRef.current - 5);
          handleBattery(mockBatteryRef.current);
          if (mockBatteryRef.current % 30 === 10) {
            mockOnlineRef.current = false;
          } else if (mockBatteryRef.current % 30 === 0) {
            mockOnlineRef.current = true;
          }
          handleOnline(mockOnlineRef.current);
        }
      } catch (_e) {
        // ignore
      }
    };

    const handleBattery = (battery: number) => {
      if (lastBatteryRef.current === battery) return;
      lastBatteryRef.current = battery;
      if (battery < LOW_BATTERY_THRESHOLD) {
        if (!lowBatteryNotifiedRef.current) {
          lowBatteryNotifiedRef.current = true;
          notifyDeviceLowBattery({ battery });
        }
      } else if (battery >= LOW_BATTERY_THRESHOLD + 20) {
        // 电量回血后（充到 40%+），重置低电标记，下次低电可再发
        lowBatteryNotifiedRef.current = false;
      }
    };

    const handleOnline = (online: boolean) => {
      if (!online) {
        if (!offlineNotifiedRef.current) {
          offlineNotifiedRef.current = true;
          notifyDeviceOffline();
        }
      } else {
        // 恢复在线后清标记
        offlineNotifiedRef.current = false;
      }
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