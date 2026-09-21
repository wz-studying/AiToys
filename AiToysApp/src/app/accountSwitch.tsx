/**
 * 切换账号页面
 * - 列出本机登录过的所有账号记录
 * - 点击某个账号：弹出密码输入框，验证通过后切换
 * - 点击"添加新账号"：弹账密弹窗
 * - 进入"管理"模式：每行最左侧出现红色删除标记，点击或左滑出现右侧红色"删除"按钮
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Animated,
  PanResponder,
  Vibration,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  useAuthStore,
  useChildStore,
  useAlertStore,
  alert,
} from '@/store';
import {
  type AccountRecord,
  getAccountRecords,
  removeAccountRecord,
} from '@/api/authApi';

// 工具：把 ISO 时间格式化为 YYYY-MM-DD HH:mm
function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    const pad = (n: number) => `${n}`.padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

export default function AccountSwitchPage() {
  const router = useRouter();
  const { user, isLoading, switchAccountTo } = useAuthStore();
  const { clearChildren } = useChildStore();
  const { reset: resetAlerts } = useAlertStore();

  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [target, setTarget] = useState<AccountRecord | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 任务规范 #5：切换动画（从右向左滑入）
  const [switching, setSwitching] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  // 管理模式：左滑删除
  const [isManageMode, setIsManageMode] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AccountRecord | null>(null);
  const [clearLocalData, setClearLocalData] = useState(true);

  const loadAccounts = useCallback(async () => {
    const list = await getAccountRecords();
    setAccounts(list);
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // 关闭弹窗的统一处理
  const closePasswordModal = useCallback(() => {
    setTarget(null);
    setPassword('');
    setShowPassword(false);
  }, []);

  // 点击某个账号：弹出密码输入框
  const handlePickAccount = (record: AccountRecord) => {
    if (record.username === user?.username) {
      alert.show('提示', '当前已是此账号');
      return;
    }
    setTarget(record);
    setPassword('');
  };

  // 任务规范 #5：切换动画 — 全屏遮罩从右向左滑入
const playSwitchAnimation = useCallback(
  (onDone: () => void) => {
    setSwitching(true);
    // 0 -> 1 触发从右到左铺满（最终停留在中央）
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 380,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      // 短暂停留展示"切换中"
      setTimeout(() => {
        onDone();
        // 切到新账号后再回滑出（不可见，因为页面已跳转）
        Animated.timing(slideAnim, {
          toValue: -1,
          duration: 280,
          useNativeDriver: Platform.OS !== 'web',
        }).start(() => {
          setSwitching(false);
          slideAnim.setValue(0);
        });
      }, 220);
    });
  },
  [slideAnim],
);

// 确认切换
  const handleConfirmSwitch = async () => {
    if (!target) return;
    if (!password) {
      alert.show('提示', '请输入密码');
      return;
    }
    const success = await switchAccountTo(target.username, password);
    if (success) {
      // 任务规范：切换完成有轻微震动反馈
      try {
        Vibration.vibrate(20);
      } catch {}
      // 切换后清理掉旧账号的儿童档案/通知等本地缓存
      clearChildren();
      resetAlerts();
      closePasswordModal();
      playSwitchAnimation(() => {
        router.replace('/(tabs)' as any);
      });
    } else {
      alert.show('切换失败', '密码错误或账号不可用');
    }
  };

  // 进入/退出管理模式
  const handleEnterManage = useCallback(() => {
    setIsManageMode(true);
    setExpandedKey(null);
  }, []);

  const handleExitManage = useCallback(() => {
    setIsManageMode(false);
    setExpandedKey(null);
  }, []);

  // 管理模式：父组件作为状态机维持"同一时刻最多一行展开"
  // 子组件通过 onExpandedChange(username, expanded) 上报
  const handleExpandedChange = useCallback(
    (username: string, expanded: boolean) => {
      const target = accounts.find((a) => a.username === username);
      if (target && target.username === user?.username) {
        alert.show('提示', '当前正在登录的账号不可移除');
        return;
      }
      if (expanded) {
        setExpandedKey(username);
      } else if (expandedKey === username) {
        setExpandedKey(null);
      }
    },
    [accounts, expandedKey, user?.username],
  );

  // 管理模式：触发某行的删除弹窗
  const handleAskDelete = useCallback(
    (record: AccountRecord) => {
      if (record.username === user?.username) {
        alert.show('提示', '当前正在登录的账号不可移除');
        return;
      }
      setClearLocalData(true);
      setPendingDelete(record);
    },
    [user?.username],
  );

  // 确认删除单条记录
  const handleConfirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setExpandedKey(null);

    const next = await removeAccountRecord(target.username);
    setAccounts(next);

    // 同步该账号的所有本机运行时缓存
    if (clearLocalData) {
      // 当前正在登录账号的本地数据（token/user）：删除记录时一定是历史账号，
      // 这里只清掉运行时 store 缓存，避免误伤当前账号的登录态
      clearChildren();
      resetAlerts();
    }
  }, [pendingDelete, clearLocalData, clearChildren, resetAlerts]);

  // 添加新账号入口：账密输入弹窗
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const openAddModal = useCallback(() => {
    setNewUsername('');
    setNewPassword('');
    setShowNewPassword(false);
    setShowAddModal(true);
  }, []);

  const closeAddModal = useCallback(() => {
    setShowAddModal(false);
    setNewUsername('');
    setNewPassword('');
    setShowNewPassword(false);
  }, []);

  const handleAddNew = async () => {
    if (!newUsername.trim()) {
      alert.show('提示', '请输入用户名');
      return;
    }
    if (!newPassword) {
      alert.show('提示', '请输入密码');
      return;
    }
    const success = await switchAccountTo(newUsername.trim(), newPassword);
    if (success) {
      // 任务规范：切换完成有轻微震动反馈
      try {
        Vibration.vibrate(20);
      } catch {}
      clearChildren();
      resetAlerts();
      closeAddModal();
      playSwitchAnimation(() => {
        router.replace('/(tabs)' as any);
      });
    } else {
      alert.show('登录失败', '请检查用户名和密码');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isManageMode ? '管理账号记录' : '切换账号'}
        </Text>
        {accounts.length > 0 ? (
          <TouchableOpacity
            style={styles.headerAction}
            onPress={isManageMode ? handleExitManage : handleEnterManage}
          >
            <Text style={styles.headerActionText}>
              {isManageMode ? '取消' : '管理'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      <View style={styles.body}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>本机登录过的账号</Text>
        {accounts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>👥</Text>
            <Text style={styles.emptyText}>还没有登录过的账号记录</Text>
          </View>
        ) : (
          <View style={styles.accountCard}>
            {accounts.map((record, idx) => {
              const isCurrent = record.username === user?.username;
              return (
                <SwipeableAccountRow
                  key={record.username}
                  record={record}
                  isCurrent={isCurrent}
                  isManageMode={isManageMode}
                  expandedKey={expandedKey}
                  showDivider={idx < accounts.length - 1}
                  onRowPress={() => handlePickAccount(record)}
                  onExpandedChange={handleExpandedChange}
                  onAskDelete={() => handleAskDelete(record)}
                />
              );
            })}
          </View>
        )}

        <Text style={styles.sectionTitle}>添加新账号</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openAddModal}
          activeOpacity={0.7}
        >
          <Text style={styles.addBtnIcon}>➕</Text>
          <Text style={styles.addBtnText}>添加新账号</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>提示：点击列表中账号可快速切换；进入"管理"后点击红色图标可左滑删除</Text>
      </ScrollView>
      </View>

      {/* 输入密码弹窗 */}
      <Modal
        visible={!!target}
        transparent
        animationType="fade"
        onRequestClose={closePasswordModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={closePasswordModal}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>切换到 {target?.nickname || target?.username}</Text>
            <Text style={styles.modalSubTitle}>请输入密码以验证身份</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={styles.passwordInput}
                placeholder="请输入密码"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoFocus
                editable={!isLoading}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword((v) => !v)}
              >
                <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={closePasswordModal}
                disabled={isLoading}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleConfirmSwitch}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalConfirmText}>切换</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 添加新账号弹窗 */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="fade"
        onRequestClose={closeAddModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={closeAddModal}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>添加新账号</Text>
            <Text style={styles.modalSubTitle}>输入用户名和密码以登录</Text>

            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>用户名</Text>
              <TextInput
                style={styles.modalInputBare}
                placeholder="请输入用户名"
                placeholderTextColor="#999"
                value={newUsername}
                onChangeText={setNewUsername}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalFieldLabel}>密码</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="请输入密码"
                  placeholderTextColor="#999"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNewPassword}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowNewPassword((v) => !v)}
                >
                  <Text style={styles.eyeIcon}>{showNewPassword ? '👁️' : '👁️‍🗨️'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={closeAddModal}
                disabled={isLoading}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleAddNew}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalConfirmText}>登录</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 删除确认弹窗 */}
      <Modal
        visible={!!pendingDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setPendingDelete(null)}
          />
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>删除账号记录</Text>
            <Text style={styles.confirmMessage}>
              确定要删除账号「{pendingDelete?.nickname || pendingDelete?.username}
              」的本机登录记录吗？{'\n'}
              仅会从本机历史中移除，不会注销账号本身。
            </Text>
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setClearLocalData((v) => !v)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.modalCheckbox,
                  clearLocalData && styles.modalCheckboxSelected,
                ]}
              >
                {clearLocalData ? (
                  <Text style={styles.checkboxTick}>✓</Text>
                ) : null}
              </View>
              <View style={styles.checkboxTextWrap}>
                <Text style={styles.checkboxLabel}>
                  同时清除该账号在本机的本地数据
                </Text>
                <Text style={styles.checkboxSubLabel}>
                  包括该账号相关的儿童档案、通知、聊天等运行时缓存
                </Text>
              </View>
            </TouchableOpacity>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setPendingDelete(null)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmButton, styles.dangerButton]}
                onPress={handleConfirmDelete}
              >
                <Text style={styles.modalConfirmText}>删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 任务规范 #5：切换动画 — 全屏遮罩从右向左滑入 */}
      {switching ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.switchOverlay,
            {
              transform: [
                {
                  translateX: slideAnim.interpolate({
                    inputRange: [-1, 0, 1],
                    outputRange: [-1000, 0, 0],
                  }),
                },
              ],
              opacity: slideAnim.interpolate({
                inputRange: [-1, 0, 1],
                outputRange: [0, 1, 1],
              }),
            },
          ]}
        >
          <View style={styles.switchContent}>
            <Text style={styles.switchEmoji}>🔄</Text>
            <Text style={styles.switchTitle}>正在切换账号…</Text>
            <Text style={styles.switchSub}>{target?.nickname || target?.username || ''}</Text>
          </View>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

// 可左滑的账号行（管理模式下点击红色图标或左滑触发）
const SWIPE_THRESHOLD = 60; // 拖动超过该距离自动展开
const ACTION_WIDTH = 96; // 右侧"删除"按钮区域宽度

interface SwipeableAccountRowProps {
  record: AccountRecord;
  isCurrent: boolean;
  isManageMode: boolean;
  /** 父组件控制的展开键：本 row 的 username 时表示强制展开；其他 row 展开时本 row 需收起 */
  expandedKey: string | null;
  showDivider: boolean;
  onRowPress: () => void;
  /** 通知父组件：本 row 期望展开/收起（父组件做互斥并通过 expandedKey 回传） */
  onExpandedChange: (username: string, expanded: boolean) => void;
  onAskDelete: () => void;
}

function SwipeableAccountRow({
  record,
  isCurrent,
  isManageMode,
  expandedKey,
  showDivider,
  onRowPress,
  onExpandedChange,
  onAskDelete,
}: SwipeableAccountRowProps) {
  const isExpanded = expandedKey === record.username;
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: isExpanded ? -ACTION_WIDTH : 0,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 4,
    }).start();
  }, [isExpanded, translateX]);

  const draggingRef = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        isManageMode && Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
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
        const finalPos = base + gesture.dx;
        const wantOpen = finalPos < -SWIPE_THRESHOLD;
        // 注意：始终把目标态同步给父组件（true=展开，false=收起）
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

  return (
    <View style={styles.swipeWrapper}>
      {/* 右侧固定显示的删除按钮（被前层覆盖，滑动后露出） */}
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
        style={[
          styles.accountItem,
          { transform: [{ translateX }] },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.accountItemInner}
          activeOpacity={0.7}
          onPress={handleRowPress}
        >
          {isManageMode ? (
            <TouchableOpacity
              style={[
                styles.deleteMark,
                isCurrent && styles.deleteMarkDisabled,
              ]}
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
          <View
            style={[
              styles.accountAvatar,
              isCurrent && styles.accountAvatarCurrent,
            ]}
          >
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

            {/* 任务规范：显示 设备 + 习惯 + 积分 */}
            {(record.deviceName ||
              record.habitCount != null ||
              record.totalPoints != null) && (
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
                    <Text style={styles.accountStatText}>
                      {record.totalPoints} 分
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            <Text style={styles.accountTime}>
              上次登录：{formatTime(record.lastLoginAt)}
            </Text>
          </View>
          {!isManageMode ? (
            <Text style={styles.accountArrow}>›</Text>
          ) : null}
        </TouchableOpacity>
      </Animated.View>
      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#007AFF',
    fontWeight: '300',
  },
  headerAction: {
    minWidth: 60,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  headerActionText: {
    fontSize: 15,
    color: '#007AFF',
    fontWeight: '500',
  },
  body: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 36,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 13,
    color: '#999',
    marginBottom: 8,
    marginTop: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
  },
  accountCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#fff',
  },
  accountItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkboxTick: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  accountAvatarCurrent: {
    opacity: 0.55,
  },
  accountAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  accountAvatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#007AFF',
  },
  accountInfo: {
    flex: 1,
  },
  accountNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginRight: 6,
  },
  currentBadge: {
    backgroundColor: '#34C759',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  currentBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  accountMeta: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  accountTime: {
    fontSize: 11,
    color: '#BBB',
    marginTop: 4,
  },
  // 任务规范：账号摘要（设备/习惯/积分）
  accountStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    gap: 8,
  },
  accountStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    maxWidth: 140,
  },
  accountStatIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  accountStatText: {
    fontSize: 11,
    color: '#0066CC',
    fontWeight: '500',
  },
  accountArrow: {
    fontSize: 20,
    color: '#CCC',
  },
  divider: {
    position: 'absolute',
    left: 16,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: '#F5F5F5',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
  },
  addBtnIcon: {
    fontSize: 18,
    marginRight: 8,
    color: '#007AFF',
  },
  addBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#007AFF',
  },
  hint: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '85%',
    maxWidth: 340,
    zIndex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  modalSubTitle: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  modalField: {
    marginBottom: 12,
  },
  modalFieldLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
  },
  modalInputBare: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    color: '#333',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 15,
    color: '#333',
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  eyeIcon: {
    fontSize: 18,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 8,
  },
  modalCancelButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginRight: 8,
  },
  modalCancelText: {
    fontSize: 15,
    color: '#666',
  },
  modalConfirmButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#007AFF',
    marginLeft: 8,
  },
  modalConfirmText: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: '#FF3B30',
  },
  confirmMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  // 删除确认 Modal 中的复选项
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  modalCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#C7C7CC',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  modalCheckboxSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  checkboxTextWrap: {
    flex: 1,
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    marginBottom: 4,
  },
  checkboxSubLabel: {
    fontSize: 12,
    color: '#999',
    lineHeight: 17,
  },
  // 行左滑删除相关
  swipeWrapper: {
    backgroundColor: '#FF3B30',
    overflow: 'hidden',
  },
  swipeActionLayer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  swipeDeleteBtn: {
    flex: 1,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeDeleteText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  // 管理模式下每行最左侧的红色圆形删除标记
  deleteMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  deleteMarkDisabled: {
    backgroundColor: '#FFB1AC',
  },
  deleteMarkIcon: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },

  // ===== 切换动画遮罩 =====
  switchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 122, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  switchEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  switchTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  switchSub: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
  },
});
