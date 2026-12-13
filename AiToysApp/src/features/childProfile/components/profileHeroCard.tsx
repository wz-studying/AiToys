import React from 'react';
import { Image, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { formatAge, getGenderLabel, type ChildStatus } from '@/api/childApi';
import { useSemanticColors } from '@/styles/useThemedStyles';
import type { ChildFormState } from '../useChildProfile';
import { useChildProfileStyles } from '../styles';

export interface StatusMeta {
  label: string;
  color: string;
  bg: string;
}

export function statusMetaOf(c: ReturnType<typeof useSemanticColors>): Record<ChildStatus, StatusMeta> {
  return {
    1: { label: '正常', color: c.success, bg: c.successTint },
    2: { label: '临时停用', color: c.warning, bg: c.warningTint },
    3: { label: '归档', color: c.textTertiary, bg: c.cardAlt },
  };
}

interface HeroCardProps {
  form: ChildFormState;
  editing: boolean;
  statusMeta: StatusMeta;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeName: (value: string) => void;
  onPickAvatar: () => void;
  onWebFileChange: (e: { target?: { files?: FileList | null } }) => void;
}

export function ProfileHeroCard({
  form,
  editing,
  statusMeta,
  fileInputRef,
  onChangeName,
  onPickAvatar,
  onWebFileChange,
}: HeroCardProps) {
  const styles = useChildProfileStyles();
  const c = useSemanticColors();

  return (
    <View style={styles.heroCard}>
      <TouchableOpacity onPress={onPickAvatar} disabled={!editing}>
        <View style={styles.bigAvatar}>
          {form.avatar ? (
            <Image source={{ uri: form.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.bigAvatarEmoji}>👶</Text>
          )}
          {editing ? (
            <View style={styles.avatarOverlay}>
              <Text style={styles.avatarOverlayText}>更换</Text>
            </View>
          ) : null}
        </View>
        {Platform.OS === 'web' && editing ? (
          <input
            ref={fileInputRef as never}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={onWebFileChange as never}
          />
        ) : null}
      </TouchableOpacity>

      {editing ? (
        <TextInput
          style={styles.heroNameInput}
          value={form.childName}
          onChangeText={onChangeName}
          placeholder="请输入姓名"
          placeholderTextColor={c.textTertiary}
          maxLength={20}
        />
      ) : (
        <Text style={styles.heroName}>{form.childName}</Text>
      )}

      <View style={styles.heroMetaRow}>
        <View style={styles.metaPill}>
          <Text style={styles.metaPillText}>
            {form.birthDate ? formatAge(form.birthDate) : '未填生日'}
          </Text>
        </View>
        <View style={styles.metaPill}>
          <Text style={styles.metaPillText}>{getGenderLabel(form.gender)}</Text>
        </View>
        {form.personality ? (
          <View style={[styles.metaPill, styles.metaPillAccent]}>
            <Text style={[styles.metaPillText, styles.metaPillAccentText]}>
              {form.personality}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
        <View style={[styles.statusDot, { backgroundColor: statusMeta.color }]} />
        <Text style={[styles.statusText, { color: statusMeta.color }]}>{statusMeta.label}</Text>
      </View>
    </View>
  );
}
