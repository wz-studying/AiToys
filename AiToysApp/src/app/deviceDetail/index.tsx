import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native';

import { useDeviceStore } from '@/store/useDeviceStore';
import { DeviceHeader } from '@/features/deviceDetail/components/deviceHeader';
import { DeviceStatusCard } from '@/features/deviceDetail/components/deviceStatusCard';
import { DeviceInfoSection } from '@/features/deviceDetail/components/deviceInfoSection';
import { DeviceActionSection } from '@/features/deviceDetail/components/deviceActionSection';
import { RenameDeviceModal } from '@/features/deviceDetail/components/renameDeviceModal';
import { UnbindModals } from '@/features/deviceDetail/components/unbindModals';
import { useDeviceDetail } from '@/features/deviceDetail/useDeviceDetail';
import { useDeviceDetailStyles } from '@/features/deviceDetail/styles';

export default function DeviceDetailScreen() {
  const styles = useDeviceDetailStyles();
  const device = useDeviceStore((s) => s.currentDevice);
  const d = useDeviceDetail(device);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <DeviceHeader title="设备详情" onBack={d.goBack} />

      {d.view ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <DeviceStatusCard view={d.view} remainingHours={d.remainingHours} />
          <DeviceInfoSection view={d.view} onEditName={d.openRename} onCopy={d.copyText} />
          <DeviceActionSection
            isSubmitting={d.isSubmitting}
            onReconnect={d.reconnect}
            onUnbind={d.openUnbind}
          />
        </ScrollView>
      ) : null}

      <RenameDeviceModal
        visible={d.renameStep === 'editing'}
        value={d.newName}
        onChange={d.setNewName}
        loading={d.isSubmitting}
        onCancel={d.cancelRename}
        onConfirm={d.saveName}
      />

      <UnbindModals
        step={d.unbindStep}
        deviceName={d.view?.deviceName ?? ''}
        nameInput={d.unbindNameInput}
        onChangeNameInput={d.setUnbindNameInput}
        codeInput={d.unbindCode}
        onChangeCodeInput={d.setUnbindCode}
        loading={d.isSubmitting}
        onCancel={d.cancelUnbind}
        onConfirmIntro={d.confirmUnbindIntro}
        onSubmitName={d.submitUnbindName}
        onSubmitCode={d.submitUnbindCode}
      />
    </SafeAreaView>
  );
}
