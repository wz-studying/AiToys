import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAuthStore, useChildStore, useAlertStore, alert } from '@/store';
import { type AccountRecord, getAccountRecords, removeAccountRecord } from '@/api/authApi';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useAccountSwitchStyles } from '@/features/accountSwitch/styles';
import { SwipeableAccountRow } from '@/features/accountSwitch/components/swipeableAccountRow';
import { PasswordModal } from '@/features/accountSwitch/components/passwordModal';
import { AddAccountModal } from '@/features/accountSwitch/components/addAccountModal';
import { DeleteConfirmModal } from '@/features/accountSwitch/components/deleteConfirmModal';
import { SwitchOverlay } from '@/features/accountSwitch/components/switchOverlay';

export default function AccountSwitchPage() {
  const styles = useAccountSwitchStyles();
  const c = useSemanticColors();

  const router = useRouter();
  const { user, isLoading, switchAccountTo } = useAuthStore();
  const { clearChildren } = useChildStore();
  const { reset: resetAlerts } = useAlertStore();

  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [target, setTarget] = useState<AccountRecord | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [switching, setSwitching] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const [isManageMode, setIsManageMode] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AccountRecord | null>(null);
  const [clearLocalData, setClearLocalData] = useState(true);

  const loadAccounts = useCallback(async () => {
    setAccounts(await getAccountRecords());
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const closePasswordModal = useCallback(() => {
    setTarget(null);
    setPassword('');
    setShowPassword(false);
  }, []);

  const handlePickAccount = (record: AccountRecord) => {
    if (record.username === user?.username) {
      alert.show('提示', '当前已是此账号');
      return;
    }
    setTarget(record);
    setPassword('');
  };

  /** 全屏遮罩从右向左滑入，覆盖页面后再跳转 */
  const playSwitchAnimation = useCallback(
    (onDone: () => void) => {
      setSwitching(true);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        setTimeout(() => {
          onDone();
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

  const runSwitch = useCallback(
    async (username: string, pwd: string) => {
      const success = await switchAccountTo(username, pwd);
      if (!success) return false;
      try {
        Vibration.vibrate(20);
      } catch {}
      clearChildren();
      resetAlerts();
      return true;
    },
    [switchAccountTo, clearChildren, resetAlerts],
  );

  const handleConfirmSwitch = async () => {
    if (!target) return;
    if (!password) {
      alert.show('提示', '请输入密码');
      return;
    }
    const ok = await runSwitch(target.username, password);
    if (!ok) {
      alert.show('切换失败', '密码错误或账号不可用');
      return;
    }
    closePasswordModal();
    playSwitchAnimation(() => router.replace('/(tabs)'));
  };

  const handleEnterManage = useCallback(() => {
    setIsManageMode(true);
    setExpandedKey(null);
  }, []);

  const handleExitManage = useCallback(() => {
    setIsManageMode(false);
    setExpandedKey(null);
  }, []);

  /** 父组件维持"同一时刻最多一行展开" */
  const handleExpandedChange = useCallback(
    (username: string, expanded: boolean) => {
      const row = accounts.find((a) => a.username === username);
      if (row && row.username === user?.username) {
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

  const handleConfirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const victim = pendingDelete;
    setPendingDelete(null);
    setExpandedKey(null);

    setAccounts(await removeAccountRecord(victim.username));

    if (clearLocalData) {
      clearChildren();
      resetAlerts();
    }
  }, [pendingDelete, clearLocalData, clearChildren, resetAlerts]);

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
    const ok = await runSwitch(newUsername.trim(), newPassword);
    if (!ok) {
      alert.show('登录失败', '请检查用户名和密码');
      return;
    }
    closeAddModal();
    playSwitchAnimation(() => router.replace('/(tabs)'));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isManageMode ? '管理账号记录' : '切换账号'}</Text>
        {accounts.length > 0 ? (
          <TouchableOpacity
            style={styles.headerAction}
            onPress={isManageMode ? handleExitManage : handleEnterManage}
          >
            <Text style={styles.headerActionText}>{isManageMode ? '取消' : '管理'}</Text>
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
              {accounts.map((record, idx) => (
                <SwipeableAccountRow
                  key={record.username}
                  record={record}
                  isCurrent={record.username === user?.username}
                  isManageMode={isManageMode}
                  expandedKey={expandedKey}
                  showDivider={idx < accounts.length - 1}
                  onRowPress={() => handlePickAccount(record)}
                  onExpandedChange={handleExpandedChange}
                  onAskDelete={() => handleAskDelete(record)}
                />
              ))}
            </View>
          )}

          <Text style={styles.sectionTitle}>添加新账号</Text>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.7}>
            <Text style={styles.addBtnIcon}>➕</Text>
            <Text style={styles.addBtnText}>添加新账号</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            提示：点击列表中账号可快速切换；进入"管理"后点击红色图标可左滑删除
          </Text>
        </ScrollView>
      </View>

      <PasswordModal
        visible={!!target}
        title={`切换到 ${target?.nickname || target?.username || ''}`}
        subtitle="请输入密码以验证身份"
        password={password}
        onChangePassword={setPassword}
        showPassword={showPassword}
        onToggleShowPassword={() => setShowPassword((v) => !v)}
        loading={isLoading}
        confirmText="切换"
        onCancel={closePasswordModal}
        onConfirm={handleConfirmSwitch}
      />

      <AddAccountModal
        visible={showAddModal}
        username={newUsername}
        password={newPassword}
        onChangeUsername={setNewUsername}
        onChangePassword={setNewPassword}
        showPassword={showNewPassword}
        onToggleShowPassword={() => setShowNewPassword((v) => !v)}
        loading={isLoading}
        onCancel={closeAddModal}
        onConfirm={handleAddNew}
      />

      <DeleteConfirmModal
        record={pendingDelete}
        clearLocalData={clearLocalData}
        onToggleClearLocalData={() => setClearLocalData((v) => !v)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {switching ? (
        <SwitchOverlay
          slide={slideAnim}
          label={target?.nickname || target?.username || newUsername}
        />
      ) : null}
    </SafeAreaView>
  );
}
