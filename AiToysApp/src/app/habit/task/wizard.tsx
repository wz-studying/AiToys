import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHabitWizard } from '@/features/habit/wizard/hooks/useHabitWizard';
import { Step1ChooseHabit } from '@/features/habit/wizard/components/step1ChooseHabit';
import { Step2Frequency } from '@/features/habit/wizard/components/step2Frequency';
import { Step3Reminder } from '@/features/habit/wizard/components/step3Reminder';
import { Step4Goal } from '@/features/habit/wizard/components/step4Goal';
import { useWizardStyles } from '@/features/habit/wizard/styles';

const STEPS = [1, 2, 3, 4] as const;

export default function HabitWizardCreate() {
  const styles = useWizardStyles();
  const wizard = useHabitWizard();
  const { form, setForm, step } = wizard;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={wizard.handleClose} hitSlop={10} style={styles.closeBtn}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>新建习惯</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.stepIndicator}>
          {STEPS.map((n) => {
            const active = step === n;
            const passed = step > n;
            return (
              <React.Fragment key={n}>
                <View
                  style={[
                    styles.stepDot,
                    active && styles.stepDotActive,
                    passed && styles.stepDotPassed,
                  ]}
                >
                  <Text
                    style={[
                      styles.stepDotText,
                      (active || passed) && styles.stepDotTextActive,
                    ]}
                  >
                    {n}
                  </Text>
                </View>
                {n < 4 && (
                  <View style={[styles.stepLine, passed && styles.stepLinePassed]} />
                )}
              </React.Fragment>
            );
          })}
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 1 && (
            <Step1ChooseHabit
              form={form}
              setForm={setForm}
              step1Done={wizard.step1Done}
            />
          )}
          {step === 2 && (
            <Step2Frequency form={form} setForm={setForm} step2Done={wizard.step2Done} />
          )}
          {step === 3 && (
            <Step3Reminder form={form} setForm={setForm} step3Done={wizard.step3Done} />
          )}
          {step === 4 && (
            <Step4Goal form={form} setForm={setForm} step4Done={wizard.step4Done} />
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step > 1 && (
            <TouchableOpacity
              style={[styles.footerBtn, styles.footerBtnSecondary]}
              onPress={wizard.goPrev}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnSecondaryText}>上一步</Text>
            </TouchableOpacity>
          )}
          {step < 4 ? (
            <TouchableOpacity
              style={[styles.footerBtn, styles.footerBtnPrimary]}
              onPress={wizard.goNext}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnPrimaryText}>下一步</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.footerBtn,
                styles.footerBtnPrimary,
                !wizard.canSubmit && styles.footerBtnDisabled,
              ]}
              onPress={wizard.handleSubmit}
              disabled={!wizard.canSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.footerBtnPrimaryText}>
                {wizard.submitting ? '创建中...' : '创建习惯'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
