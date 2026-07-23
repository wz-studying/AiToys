/**
 * RedeemConfirmModal - 兑换确认弹窗
 */

import React from 'react';
import { Modal, View, Text } from 'react-native';
import { Button } from '@/components/ui';
import { commonStyles } from '../styles';
import type { PointsProduct } from '../api';

interface Props {
  visible: boolean;
  product: PointsProduct | null;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const RedeemConfirmModal = React.memo(function RedeemConfirmModal({
  visible,
  product,
  loading,
  onConfirm,
  onCancel,
}: Props) {
  if (!product) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onCancel}
      />
    );
  }
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={commonStyles.modalMask}>
        <View style={commonStyles.modalCard}>
          <Text style={commonStyles.modalEmoji}>{product.icon}</Text>
          <Text style={commonStyles.modalTitle}>兑换 {product.name}</Text>
          <Text style={commonStyles.modalDesc}>
            确认要兑换「{product.name}」吗？将消耗 {product.cost} 积分。
          </Text>
          <View style={commonStyles.modalActions}>
            <View style={commonStyles.modalAction}>
              <Button
                title="取消"
                variant="secondary"
                size="md"
                block
                onPress={onCancel}
              />
            </View>
            <View style={commonStyles.modalAction}>
              <Button
                title={loading ? '处理中...' : '确认兑换'}
                variant="brand"
                size="md"
                block
                loading={loading}
                onPress={onConfirm}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
});
