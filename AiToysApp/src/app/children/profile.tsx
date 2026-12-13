import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useChildProfile } from '@/features/childProfile/useChildProfile';
import { useChildProfileStyles } from '@/features/childProfile/styles';
import { ProfileHeroCard, statusMetaOf } from '@/features/childProfile/components/profileHeroCard';
import { ProfileFormCard } from '@/features/childProfile/components/profileFormCard';
import { ProfileFooter } from '@/features/childProfile/components/profileFooter';

export default function ChildProfilePage() {
  const styles = useChildProfileStyles();
  const c = useSemanticColors();
  const router = useRouter();
  const params = useLocalSearchParams();
  const childId = Number(params.id);

  const p = useChildProfile(childId);

  if (p.loading) {
    return (
      <View style={styles.fullCenter}>
        <ActivityIndicator color={c.info} size="large" />
        <Text style={styles.loadingText}>加载档案中...</Text>
      </View>
    );
  }

  if (!p.detail) {
    return (
      <View style={styles.fullCenter}>
        <Text style={styles.emptyEmoji}>😢</Text>
        <Text style={styles.emptyText}>未找到该儿童档案</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>儿童档案</Text>
        {!p.editing ? (
          <TouchableOpacity
            onPress={() => p.setEditing(true)}
            hitSlop={10}
            style={styles.editIconBtn}
          >
            <Text style={styles.editIcon}>✏️</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ProfileHeroCard
          form={p.form}
          editing={p.editing}
          statusMeta={statusMetaOf(c)[p.form.status] ?? statusMetaOf(c)[1]}
          fileInputRef={p.fileInputRef}
          onChangeName={(v) => p.setField('childName', v)}
          onPickAvatar={p.pickAvatar}
          onWebFileChange={p.onWebFileChange}
        />

        <ProfileFormCard
          form={p.form}
          editing={p.editing}
          error={p.formError}
          setField={p.setField}
        />

        <Text style={styles.tipText}>💡 点击右上角 ✏️ 进入编辑模式，修改后请保存</Text>

        <View style={{ height: 80 }} />
      </ScrollView>

      {p.editing ? (
        <ProfileFooter saving={p.saving} onCancel={p.cancel} onSave={p.save} />
      ) : null}
    </View>
  );
}
