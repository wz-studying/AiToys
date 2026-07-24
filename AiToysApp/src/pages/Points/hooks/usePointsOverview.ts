/**
 * usePointsOverview - 积分总览
 *
 * 设计：
 *  - store 里的 account 是 source of truth（包含本地 addPoints 累加 + addLocalTransaction 流水）
 *  - 拉远端成功后：
 *     - store 为空 → 用远端种子值初始化
 *     - store 已有（本地累加）→ **取远端 vs 本地的最大值**，避免覆盖回退
 *       （场景：本地打卡 +30 后又重新进页面，远端还没同步，本地是 80，远端是 20 → 保留 80）
 *  - 本地 transaction 列表始终叠加在明细上（由 usePointsTransactions 处理）
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { pointsApi, type PointsOverview } from '../api';
import { usePointsStore } from '@/store/usePointsStore';

export function usePointsOverview(childId?: string | number | null) {
  const [loading, setLoading] = useState(true);
  const reqIdRef = useRef(0);
  const storeAccount = usePointsStore((s) => s.account);
  const localTransactions = usePointsStore((s) => s.transactions);
  const syncAccount = usePointsStore((s) => s.syncAccount);

  const refresh = useCallback(async () => {
    if (!childId) {
      setLoading(false);
      return;
    }
    const myReqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const data = await pointsApi.getOverview(childId);
      if (myReqId !== reqIdRef.current) return;

      const isOtherChild =
        storeAccount && storeAccount.childId !== Number(childId);

      // 本地今日新增的累加值（来自 addLocalTransaction 的 amount 正数和）
      const localTodayDelta = localTransactions
        .filter(
          (t) =>
            t.childId === Number(childId) &&
            typeof t.amount === 'number' &&
            t.amount > 0,
        )
        .reduce((sum, t) => sum + t.amount, 0);

      // store 已存在的本地累加值（来自 addPoints 失败兜底时的累加）
      // 通过 storeAccount.totalPoints 与本地流水 delta 之间的差值来近似"远端基线"
      const remoteBaselineTotal =
        storeAccount && !isOtherChild
          ? Math.max(0, storeAccount.totalPoints - localTodayDelta)
          : 0;

      const hasRealData =
        data &&
        (data.totalPoints > 0 ||
          data.usedPoints > 0 ||
          data.availablePoints > 0);

      if (hasRealData) {
        // 顶部总额 = max(远端总额, 本地总额含今日新增)
        //   - 如果远端还没收到今日打卡（远端 < 本地），保留本地累加
        //   - 如果远端是最新权威值且 ≥ 本地，使用远端
        const mergedTotal = Math.max(
          data.totalPoints,
          storeAccount && !isOtherChild
            ? storeAccount.totalPoints
            : data.totalPoints,
        );
        const mergedAvailable = Math.max(
          data.availablePoints,
          storeAccount && !isOtherChild
            ? storeAccount.availablePoints
            : data.availablePoints,
        );

        syncAccount({
          childId: Number(childId),
          totalPoints: mergedTotal,
          usedPoints: data.usedPoints,
          availablePoints: mergedAvailable,
          createdAt:
            storeAccount && !isOtherChild
              ? storeAccount.createdAt
              : new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else if (!storeAccount || isOtherChild) {
        // 远端无真数据 + store 为空 → 写入 0 账户作为兜底
        syncAccount({
          childId: Number(childId),
          totalPoints: 0,
          usedPoints: 0,
          availablePoints: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else if (localTodayDelta > 0) {
        // 远端无真数据 + store 已有 + 本地有今日新增
        // 确保 totalPoints 至少包含本地新增（防止其它流程误清零）
        if (storeAccount.totalPoints < localTodayDelta) {
          syncAccount({
            ...storeAccount,
            totalPoints: localTodayDelta,
            availablePoints: Math.max(
              storeAccount.availablePoints,
              localTodayDelta,
            ),
            updatedAt: new Date().toISOString(),
          });
        }
      }
      // 兜底：保留 remoteBaselineTotal 供未来排查使用
      void remoteBaselineTotal;
    } catch {
      if (myReqId !== reqIdRef.current) return;
      // 失败不覆盖 store
    } finally {
      if (myReqId === reqIdRef.current) setLoading(false);
    }
  }, [childId, storeAccount, localTransactions, syncAccount]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // 从 store 同步读账户，转换为 PointsOverview 形态
  const overview: PointsOverview | null = storeAccount
    ? {
        totalPoints: storeAccount.totalPoints,
        usedPoints: storeAccount.usedPoints,
        availablePoints: storeAccount.availablePoints,
      }
    : null;

  return { overview, loading, refresh };
}
