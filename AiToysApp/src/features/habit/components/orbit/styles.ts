import { StyleSheet } from 'react-native';
import { spacing, fontWeight } from '@/styles/designTokens';
import { orbitColors } from '../orbitColors';
import { CENTER_AVATAR_SIZE, PLANET_SIZE } from './layout';

export const planetStyles = StyleSheet.create({
  // 星球外层包裹，overflow 必须可见，否则裁掉外发光
  dotWrapper: {
    width: PLANET_SIZE,
    height: PLANET_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  // +1 ✨ 从星球顶部浮出，不拦点击
  plusOneFloat: {
    position: 'absolute',
    top: -12,
    fontSize: 18,
    fontWeight: '800',
    color: orbitColors.plusOne,
    ...({
      textShadow: `0px 1px 3px ${orbitColors.textShadow}`,
    } as object),
    letterSpacing: 0.5,
  },
  glowLayer: {
    position: 'absolute',
    width: PLANET_SIZE + 14,
    height: PLANET_SIZE + 14,
    borderRadius: (PLANET_SIZE + 14) / 2,
    top: -7,
    left: -7,
  },
  glowLayerAndroid: {
    position: 'absolute',
    width: PLANET_SIZE + 14,
    height: PLANET_SIZE + 14,
    borderRadius: (PLANET_SIZE + 14) / 2,
    top: -7,
    left: -7,
  },
  highlightRing: {
    position: 'absolute',
    width: PLANET_SIZE + 20,
    height: PLANET_SIZE + 20,
    borderRadius: (PLANET_SIZE + 20) / 2,
    top: -10,
    left: -10,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  dot: {
    width: PLANET_SIZE,
    height: PLANET_SIZE,
    borderRadius: PLANET_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: orbitColors.planetIdle,
    borderColor: 'transparent',
  },
  dotIcon: {
    fontSize: 32,
  },
  checkBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: orbitColors.checkBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: {
    fontSize: 8,
    color: orbitColors.labelIdle,
  },
});

export const orbitStyles = StyleSheet.create({
  outer: {
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    marginBottom: -spacing.xs,
  },
  container: {
    aspectRatio: 1,
    width: '100%',
    overflow: 'visible',
  },
  // 轨道底图保持 840 原生像素，缩放交给父容器
  orbitBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 840,
    height: 840,
    opacity: 0.55,
  },
  skyLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    isolation: 'isolate',
  },
  decorStar: {
    position: 'absolute',
  },
  orbitWrapper: {
    position: 'relative',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'visible',
    paddingBottom: spacing.xl,
  },
  planet: {
    position: 'absolute',
    alignItems: 'center',
  },
  planetLabel: {
    fontSize: 9,
    color: orbitColors.labelIdle,
    textAlign: 'center',
    marginTop: 2,
    width: 56,
    fontWeight: '600',
  },
  planetLabelDone: {
    color: orbitColors.labelDone,
    fontWeight: fontWeight.semibold,
  },
  centerDot: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    top: '50%',
    left: '50%',
    marginTop: -CENTER_AVATAR_SIZE / 2,
    marginLeft: -CENTER_AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrapper: {
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerGlowLayer: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE + 28,
    height: CENTER_AVATAR_SIZE + 28,
    borderRadius: (CENTER_AVATAR_SIZE + 28) / 2,
    top: -14,
    left: -14,
    backgroundColor: orbitColors.centerHaloInner,
    boxShadow: orbitColors.centerHaloShadow,
  },
  centerHaloRing: {
    position: 'absolute',
    width: CENTER_AVATAR_SIZE + 56,
    height: CENTER_AVATAR_SIZE + 56,
    borderRadius: (CENTER_AVATAR_SIZE + 56) / 2,
    top: -28,
    left: -28,
    backgroundColor: orbitColors.centerHaloOuter,
  },
  centerAvatar: {
    width: CENTER_AVATAR_SIZE,
    height: CENTER_AVATAR_SIZE,
    borderRadius: CENTER_AVATAR_SIZE / 2,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: orbitColors.centerAvatarBorder,
  },
  centerAvatarGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  centerAvatarEmoji: {
    fontSize: 42,
  },
});
