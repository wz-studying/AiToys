import React from 'react';
import { ScrollView, StatusBar, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/styles/designTokens';
import { useProfileStyles } from '@/features/profile/styles';
import { FamilyCard } from '@/features/profile/components/familyCard';
import { LivenessSection } from '@/features/profile/components/livenessSection';
import { PersonalitySection } from '@/features/profile/components/personalitySection';
import { VoiceSection } from '@/features/profile/components/voiceSection';
import { ChatHistorySection } from '@/features/profile/components/chatHistorySection';
import { AllSettingsButton } from '@/features/profile/components/allSettingsButton';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const styles = useProfileStyles();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={styles.topTitle}>🏠 小智的家</Text>
        <Text style={styles.topSubtitle}>为孩子定制专属陪伴体验</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + spacing.xxxl }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cardWrap}>
          <FamilyCard />
        </View>

        <LivenessSection />
        <PersonalitySection />
        <VoiceSection />
        <ChatHistorySection />
        <AllSettingsButton />

        <Text style={styles.versionText}>版本 v2.1.3</Text>
      </ScrollView>
    </View>
  );
}
