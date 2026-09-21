/**
 * 通知监听 Host
 *
 * 职责：
 *   1. App 启动时注册权限 + Android Channel
 *   2. 监听通知接收事件（前台收到时用 Toast 提示，避免遮挡 UI）
 *   3. 监听通知点击事件（携带 deeplink 时通过 router 跳转）
 *   4. 周报定时调度
 *
 * 必须在根 layout 挂载一次：<NotificationHost />
 */

import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { toast } from '@/store/useToastStore';
import {
  isAvailable,
  registerForPushNotifications,
  setupChannels,
  Notifications,
  scheduleWeeklyReport,
} from './notificationService';
import { eventBus, HabitEvents } from '@/utils/eventBusUtils';

export function NotificationHost() {
  const router = useRouter();
  const lastNotifId = useRef<string | null>(null);
  const responseSub = useRef<any>(null);
  const receivedSub = useRef<any>(null);

  // ============ 启动初始化 ============
  useEffect(() => {
    if (!isAvailable) return;

    let mounted = true;

    (async () => {
      // 1. 注册 Android Channel
      await setupChannels();

      // 2. 请求权限 + 获取 Token
      const token = await registerForPushNotifications();
      if (!mounted) return;
      if (token) {
        console.log('[notification] push token:', token);
        // TODO: 上报到业务服务端（按账号/角色注册）
      }
    })();

    // 3. 监听通知响应（点击）
    if (Notifications?.addNotificationResponseReceivedListener) {
      responseSub.current = Notifications.addNotificationResponseReceivedListener(
        (response: any) => {
          const data = response?.notification?.request?.content?.data || {};
          handleNotificationData(data);
        },
      );
    }

    // 4. 监听通知接收（前台）
    if (Notifications?.addNotificationReceivedListener) {
      receivedSub.current = Notifications.addNotificationReceivedListener(
        (notification: any) => {
          const id = notification?.request?.identifier;
          if (id === lastNotifId.current) return; // 去重
          lastNotifId.current = id;

          const content = notification?.request?.content || {};
          const title = content.title || '新通知';
          const body = content.body || '';
          toast.info(title, body);

          // 习惯完成通知：触发 App 内庆典动画
          const data = content.data || {};
          if (data.category === 'habit_completed' || data.showCelebration) {
            eventBus.emit(HabitEvents.COMPLETED, {
              habitName: data.habitName,
              habitIcon: data.habitIcon,
              childName: data.childName,
              points: data.points,
              streak: data.streak,
            });
          }
        },
      );
    }

    // 5. 处理冷启动（App 未运行时被点击通知）
    if (Notifications?.getLastNotificationResponseAsync) {
      Notifications.getLastNotificationResponseAsync().then((response: any) => {
        if (response) {
          const data = response?.notification?.request?.content?.data || {};
          handleNotificationData(data);
        }
      }).catch(() => {});
    }

    // 6. 周报定时
    try {
      scheduleWeeklyReport();
    } catch (_e) {}

    // 7. AppState 恢复时再次轮询（iOS 偶尔漏触发）
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        Notifications?.getLastNotificationResponseAsync?.()
          ?.then((response: any) => {
            if (response && response.notification.request.identifier !== lastNotifId.current) {
              handleNotificationData(response.notification.request.content.data || {});
              lastNotifId.current = response.notification.request.identifier;
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      mounted = false;
      try { responseSub.current?.remove?.(); } catch (_e) {}
      try { receivedSub.current?.remove?.(); } catch (_e) {}
      sub.remove?.();
    };
  }, []);

  return null;
}

// ============ 内部：解析 deeplink 并跳转 ============
function handleNotificationData(data: any) {
  if (!data || !data.deeplink) return;

  try {
    // expo-router 支持 pathname?param=value&param2=value2 格式
    const [pathname, queryStr] = data.deeplink.split('?');
    // 复用 useRouter 不在 hooks 内不安全 → 退化为 Linking
    // 这里只在数据处理函数内，不属于 hooks，所以可以重新取 router
    // 用一个微任务延迟，等 router ready
    setTimeout(() => {
      try {
        // 动态 import 避免 SSR 报错
        const { router } = require('expo-router');
        if (router && typeof router.push === 'function') {
          const url = queryStr ? `${pathname}?${queryStr}` : pathname;
          router.push(url);
        }
      } catch (e) {
        console.warn('[notification] router push failed:', e);
      }
    }, 0);
  } catch (err) {
    console.warn('[notification] handle deeplink failed:', err);
  }
}
