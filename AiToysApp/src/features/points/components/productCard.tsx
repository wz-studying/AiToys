/**
 * ProductCard - 兑换商品卡
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Button } from '@/components/common';
import { usePointsStyles } from '../styles';
import type { PointsProduct } from '../api';

interface Props {
  product: PointsProduct;
  /** 当前可用积分（用于决定按钮是否禁用） */
  available: number;
  onPress: () => void;
}

export const ProductCard = React.memo(function ProductCard({
  product,
  available,
  onPress,
}: Props) {
  const styles = usePointsStyles();
  const affordable = available >= product.cost;
  return (
    <View style={styles.productCard}>
      <View style={styles.productIconCircle}>
        <Text style={styles.productIconText}>{product.icon}</Text>
      </View>
      <Text style={styles.productName} numberOfLines={1}>
        {product.name}
      </Text>
      <Text style={styles.productCost}>
        ⭐ {product.cost} 分
      </Text>
      <Button
        title={affordable ? '兑换' : '积分不足'}
        variant={affordable ? 'brand' : 'secondary'}
        size="sm"
        block
        onPress={onPress}
        style={styles.redeemBtn}
      />
    </View>
  );
});
