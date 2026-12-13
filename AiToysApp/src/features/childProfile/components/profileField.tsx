import React from 'react';
import { Text, View } from 'react-native';

import { useChildProfileStyles } from '../styles';

interface FieldProps {
  label: string;
  required?: boolean;
  editing: boolean;
  displayValue: string;
  children?: React.ReactNode;
}

/** 字段行：编辑态渲染控件，只读态渲染文本 */
export function ProfileField({ label, required, editing, displayValue, children }: FieldProps) {
  const styles = useChildProfileStyles();

  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.required}>*</Text> : null}
      </Text>
      {editing ? (
        <>{children}</>
      ) : (
        <Text style={styles.fieldValue} numberOfLines={2}>
          {displayValue}
        </Text>
      )}
    </View>
  );
}
