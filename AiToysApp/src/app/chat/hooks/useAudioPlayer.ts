/**
 * useAudioPlayer - 全局单例音频播放器
 *
 * - 同一时间只能播放一个音频（切换时自动暂停上一个）
 * - Web 端用 HTMLAudioElement 池化；Native 端为占位（实际项目接 expo-av）
 * - 通过订阅模式把"其他播放器停止"广播给所有 UI 组件
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { chatApi } from '../api';

// ===== 全局单例 =====
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const audioCache: Map<string, any> = new Map();
let currentPlayingKey: string | null = null;

type Listener = () => void;
const listeners = new Set<Listener>();
function notifyStop() {
  listeners.forEach((l) => l());
}

export function subscribeAudioStop(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function stopCurrent() {
  if (!currentPlayingKey) return;
  const cur = audioCache.get(currentPlayingKey);
  if (cur) {
    try {
      if (Platform.OS === 'web') {
        cur.pause();
        cur.currentTime = 0;
      } else {
        cur.stopAsync?.();
        cur.unloadAsync?.();
        audioCache.delete(currentPlayingKey);
      }
    } catch {
      /* ignore */
    }
  }
  currentPlayingKey = null;
}

function getAudio(key: string, src: string) {
  if (audioCache.has(key)) return audioCache.get(key);
  if (Platform.OS === 'web') {
    const el = new window.Audio(src);
    el.preload = 'metadata';
    audioCache.set(key, el);
    return el;
  }
  return null;
}

export interface AudioController {
  /** 当前是否在本组件播放中 */
  playing: boolean;
  /** 总时长（秒，Web 上是 metadata loaded 后才能拿到） */
  duration: number;
  /** 切换播放/暂停 */
  toggle: () => Promise<void>;
  /** 强制暂停 */
  stop: () => void;
}

export function useAudioPlayer(audioSrc: string | null): AudioController {
  // 不同的 src 用 key 区分；同一个 src 共享一个 Audio 对象和一个 playing 状态
  const key = audioSrc ?? '__none__';
  const [, force] = useState(0);
  const rerender = useCallback(() => force((n) => n + 1), []);
  const myStateRef = useRef<'idle' | 'playing'>('idle');

  useEffect(() => {
    return subscribeAudioStop(() => {
      if (myStateRef.current === 'playing') {
        myStateRef.current = 'idle';
        rerender();
      }
    });
  }, [rerender]);

  // 卸载时如果自己在播，停止
  useEffect(() => {
    return () => {
      if (myStateRef.current === 'playing' && currentPlayingKey === key) {
        stopCurrent();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = useCallback(async () => {
    if (!audioSrc) return;
    const resolved = chatApi.resolveAudioUrl(audioSrc);
    if (!resolved) return;

    // 切换前先停掉其它
    if (currentPlayingKey && currentPlayingKey !== key) {
      stopCurrent();
      notifyStop();
    }

    if (myStateRef.current === 'playing') {
      // 自己暂停
      stopCurrent();
      myStateRef.current = 'idle';
      rerender();
      return;
    }

    const audio = getAudio(key, resolved);
    if (Platform.OS === 'web') {
      if (!audio) return;
      try {
        audio.currentTime = 0;
        await audio.play();
        currentPlayingKey = key;
        myStateRef.current = 'playing';
        rerender();
        audio.onended = () => {
          if (currentPlayingKey === key) {
            currentPlayingKey = null;
          }
          myStateRef.current = 'idle';
          rerender();
        };
      } catch {
        myStateRef.current = 'idle';
        rerender();
      }
    } else {
      // RN 占位：用 setTimeout 模拟播放完成
      currentPlayingKey = key;
      myStateRef.current = 'playing';
      rerender();
      // 默认 3 秒
      setTimeout(() => {
        if (currentPlayingKey === key) {
          currentPlayingKey = null;
          myStateRef.current = 'idle';
          rerender();
        }
      }, 3000);
    }
  }, [audioSrc, key, rerender]);

  const stop = useCallback(() => {
    if (myStateRef.current === 'playing') {
      stopCurrent();
      myStateRef.current = 'idle';
      rerender();
    }
  }, [rerender]);

  return {
    playing: myStateRef.current === 'playing',
    duration: 0,
    toggle,
    stop,
  };
}
