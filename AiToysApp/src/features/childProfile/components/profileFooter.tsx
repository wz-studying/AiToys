import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useChildProfileStyles } from '../styles';

interface ProfileFooterProps {
  saving: boolean;
  onCancel: () => void;
  onSave: () => void;
}

export function ProfileFooter({ saving, onCancel, onSave }: ProfileFooterProps) {
  const styles = useChildProfileStyles();
  const c = useSemanticColors();

  return (
    <View style={styles.footer}>
      <TouchableOpacity
        style={[styles.footerBtn, styles.footerCancel]}
        onPress={onCancel}
        disabled={saving}
      >
        <Text style={styles.footerCancelText}>取消</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.footerBtn, styles.footerSave, saving && styles.footerSaveDisabled]}
        onPress={onSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={c.textInverse} size="small" />
        ) : (
          <Text style={styles.footerSaveText}>保存</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
