import React, { useEffect, useRef } from 'react';
import { Animated, PanResponder, Platform, Text, TouchableOpacity, View } from 'react-native';

import type { AccountRecord } from '@/api/authApi';
import { formatLoginTime } from '../time';
import { ACTION_WIDTH, useAccountSwitchStyles } from '../styles';

/** 拖动超过该距离自动展开 */
const SWIPE_THRESHOLD = 60;

interface SwipeableAccountRowProps {
  record: AccountRecord;
  isCurrent: boolean;
  isManageMode: boolean;
  /** 父组件维护的互斥展开键，等于本行 username 时强制展开 */
  expandedKey: string | null;
  showDivider: boolean;
  onRowPress: () => void;
  onExpandedChange: (username: string, expanded: boolean) => void;
  onAskDelete: () => void;
}

export function SwipeableAccountRow({
  record,
  isCurrent,
  isManageMode,
  expandedKey,
  showDivider,
  onRowPress,
  onExpandedChange,
  onAskDelete,
}: SwipeableAccountRowProps) {
  const styles = useAccountSwitchStyles();

  const isExpanded = expandedKey === record.username;
  const translateX = useRef(new Animated.Value(0)).current;
  const draggingRef = useRef(false);

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: isExpanded ? -ACTION_WIDTH : 0,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 4,
    }).start();
  }, [isExpanded, translateX]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        isManageMode &&
        Math.abs(gesture.dx) > 8 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderGrant: () => {
        if (!isManageMode) return;
        draggingRef.current = true;
        translateX.stopAnimation();
      },
      onPanResponderMove: (_, gesture) => {
        if (!isManageMode || !draggingRef.current) return;
        const base = isExpanded ? -ACTION_WIDTH : 0;
        let next = base + gesture.dx;
        if (next > 0) next = 0;
        if (next < -ACTION_WIDTH * 1.3) next = -ACTION_WIDTH * 1.3;
        translateX.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        if (!isManageMode) {
          draggingRef.current = false;
          Animated.spring(translateX, {
            toValue: isExpanded ? -ACTION_WIDTH : 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
          return;
        }
        draggingRef.current = false;
        const base = isExpanded ? -ACTION_WIDTH : 0;
        const wantOpen = base + gesture.dx < -SWIPE_THRESHOLD;
        // 始终把目标态同步给父组件：true=展开，false=收起
        onExpandedChange(record.username, wantOpen);
      },
      onPanResponderTerminate: () => {
        draggingRef.current = false;
      },
    }),
  ).current;

  const handleRowPress = () => {
    if (isManageMode) return;
    onRowPress();
  };

  const hasStats =
    record.deviceName || record.habitCount != null || record.totalPoints != null;

  return (
    <View style={styles.swipeWrapper}>
      {/* 右侧删除按钮，被前层覆盖，左滑后露出 */}
      <View style={styles.swipeActionLayer}>
        <TouchableOpacity
          style={styles.swipeDeleteBtn}
          onPress={onAskDelete}
          activeOpacity={0.85}
        >
          <Text style={styles.swipeDeleteText}>删除</Text>
        </TouchableOpacity>
      </View>

      <Animated.View
        style={[styles.accountItem, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.accountItemInner}
          activeOpacity={0.7}
          onPress={handleRowPress}
        >
          {isManageMode ? (
            <TouchableOpacity
              style={[styles.deleteMark, isCurrent && styles.deleteMarkDisabled]}
              onPress={() => {
                if (isCurrent) return;
                onExpandedChange(record.username, !isExpanded);
              }}
              disabled={isCurrent}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.deleteMarkIcon}>✕</Text>
            </TouchableOpacity>
          ) : null}
          <View style={[styles.accountAvatar, isCurrent && styles.accountAvatarCurrent]}>
            <Text style={styles.accountAvatarText}>
              {(record.nickname || record.username).slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={styles.accountInfo}>
            <View style={styles.accountNameRow}>
              <Text style={styles.accountName}>
                {record.childName || record.nickname || record.username}
              </Text>
              {isCurrent ? (
                <View style={styles.currentBadge}>
                  <Text style={styles.currentBadgeText}>当前</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.accountMeta}>@{record.username}</Text>

            {hasStats ? (
              <View style={styles.accountStatsRow}>
                {record.deviceName ? (
                  <View style={styles.accountStatItem}>
                    <Text style={styles.accountStatIcon}>📱</Text>
                    <Text style={styles.accountStatText} numberOfLines={1}>
                      {record.deviceName}
                    </Text>
                  </View>
                ) : null}
                {record.habitCount != null ? (
                  <View style={styles.accountStatItem}>
                    <Text style={styles.accountStatIcon}>🎯</Text>
                    <Text style={styles.accountStatText}>
                      习惯 {record.habitCount} 项
                    </Text>
                  </View>
                ) : null}
                {record.totalPoints != null ? (
                  <View style={styles.accountStatItem}>
                    <Text style={styles.accountStatIcon}>⭐</Text>
                    <Text style={styles.accountStatText}>{record.totalPoints} 分</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.accountTime}>
              上次登录：{formatLoginTime(record.lastLoginAt)}
            </Text>
          </View>
          {!isManageMode ? <Text style={styles.accountArrow}>›</Text> : null}
        </TouchableOpacity>
      </Animated.View>
      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
}
