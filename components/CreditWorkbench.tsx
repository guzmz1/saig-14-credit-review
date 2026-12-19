"use client";

import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  Award,
  CheckCircle2,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import type { CreditAnalyticsPayload, StudentCreditDetail } from "@/lib/credit-engine";
import type { CheatPatternTag, TaskCategory } from "@/lib/types";
import { formatYuan } from "@/lib/format";

interface CreditWorkbenchProps {
  onScoreSynced?: () => void;
  onGoToMatch?: () => void;
}

const RULE_LABELS: Record<Exclude<CheatPatternTag, "NORMAL">, { name: string; desc: string }> = {
  PAIR_FREQUENT: { name: "双人高频互刷", desc: "同两人短期双向高频互评" },
  FLASH_COMPLETE: { name: "闪电异常完单", desc: "配送耗时 <2 分钟物理不可能" },
  RING_COLLUSION: { name: "小团体环形刷单", desc: "A→B→C→A 闭环循环互刷" },
  TINY_TEMPLATE: { name: "低额复读机好评", desc: "≤1.5元单批量重复模板评语" },
};

export function CreditWorkbench({ onScoreSynced, onGoToMatch }: CreditWorkbenchProps) {
  const [report, setReport] = useState<CreditAnalyticsPayload | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentCreditDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  // Mutual review form
  const [linkedOrderId, setLinkedOrderId] = useState<string>("");
  const [requesterId, setRequesterId] = useState<string>("STU-01");
  const [helperId, setHelperId] = useState<string>("STU-02");
  const [category, setCategory] = useState<TaskCategory>("带饭");
  const [reqRating, setReqRating] = useState<number>(5);
  const [helpRating, setHelpRating] = useState<number>(5);
  const [onTime, setOnTime] = useState<boolean>(true);
  const [comment, setComment] = useState<string>("非常准时，送达态度超好，感谢同学顺路帮忙！");

  const fetchCredit = async () => {
    const res = await fetch("/api/credit", { cache: "no-store" });
    const json = await res.json();
    if (json.ok) {
      setReport(json.report);
      setSelectedStudent((prev) => {
        if (!prev) return json.report.studentCredits[0] ?? null;
        return (
          json.report.studentCredits.find(
            (s: StudentCreditDetail) => s.studentId === prev.studentId
          ) ?? json.report.studentCredits[0]
        );
      });
    }
  };

  useEffect(() => {
    fetchCredit();
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review",
          linkedEscrowOrderId: linkedOrderId || undefined,
          requesterId,
          helperId,
          category,
          amountCents: 850,
          requesterRating: reqRating,
          helperRating: helpRating,
          onTime,
          durationMinutes: 18,
          comment,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setToast({ kind: "error", text: json.error || "互评提交失败" });
        return;
      }
      setReport(json.report);
      const updatedHelper = json.report.studentCredits.find(
        (s: StudentCreditDetail) => s.studentId === helperId
      );
      if (updatedHelper) setSelectedStudent(updatedHelper);
      setLinkedOrderId("");
      setToast({ kind: "success", text: json.message });
      onScoreSynced?.();
    } finally {
      setBusy(false);
    }
  };

  const handleInjectFraud = async (ruleCode: Exclude<CheatPatternTag, "NORMAL">) => {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "inject_fraud", ruleCode }),
      });
      const json = await res.json();
      if (json.ok) {
        setReport(json.report);
        setToast({ kind: "success", text: json.message });
        onScoreSynced?.();
      }
    } finally {
      setBusy(false);
    }
  };

  if (!report) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        正在对 220+ 条互助记录运行公开信用公式与 4 类反刷分算法...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Red-line compliance banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>{report.scopeNotice}</span>
        </div>
        {onGoToMatch && (
          <button
            type="button"
            onClick={onGoToMatch}
            className="rounded-lg bg-emerald-700 px-3 py-1 font-semibold text-white hover:bg-emerald-800"
          >
            查看匹配派单 →
          </button>
        )}
      </div>

      {toast && (
        <div
          role="alert"
          className={`sticky top-[74px] z-20 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-md backdrop-blur ${
            toast.kind === "success"
              ? "border-emerald-300 bg-emerald-50/95 text-emerald-900"
              : "border-rose-300 bg-rose-50/95 text-rose-900"
          }`}
        >
          {toast.kind === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Top KPI Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">已分析模拟订单总量</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
            {report.totalOrdersAnalyzed} <span className="text-xs font-normal text-slate-500">单</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            有效计分 <strong className="text-emerald-700">{report.validOrderCount}</strong> 单 ·
            刷分剔除 <strong className="text-rose-700">{report.flaggedOrderCount}</strong> 单
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-rose-800">反刷分雷达检出</span>
            <AlertOctagon className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-rose-700">
            {report.fraudAlerts.length} <span className="text-xs font-normal">起异常团伙</span>
          </div>
          <p className="mt-1 text-xs text-rose-800/80">
            覆盖 4 类刷分识别模型（高频/闪电/环刷/低额复读）
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              全员公开透明的信用分计算公式（手算 100% 一致）
            </span>
            <Award className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
            信用分 = 60(基础) + 履约率×20 + 有效好评率×15 + min(5, 互助对象数×0.5) - 迟到单数×2 - 刷分命中类数×10
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            * 所有被反刷分算法标记的异常订单自动剔除，不产生任何正加分，并额外扣罚 10 分/类；新人暂无记录按 0.80 履约与 0.70 好评基线起步。
          </p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 7 cols: Anti-Cheat Alerts + Leaderboard & Formula Breakdown */}
        <div className="space-y-5 lg:col-span-7">
          {/* Anti-Cheat Radar Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="risks" tabIndex={-1} className="text-sm font-semibold text-slate-900">
                  异常互评记录
                </h2>
                <p className="text-xs text-slate-500">
                  可点击右侧按钮现场注入新的刷分行为，实时观察算法自动抓捕与扣分
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(RULE_LABELS) as Array<Exclude<CheatPatternTag, "NORMAL">>).map(
                  (code) => (
                    <button
                      key={code}
                      type="button"
                      disabled={busy}
                      onClick={() => handleInjectFraud(code)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Zap className="h-3 w-3" />
                      注入：{RULE_LABELS[code].name}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {report.fraudAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {alert.ruleName}
                      </span>
                      <span className="font-semibold text-slate-900">
                        涉事同学：{alert.involvedStudentNames.join("、")}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-rose-700">
                      剔除异常单 {alert.flaggedOrderIds.length} 笔
                    </span>
                  </div>
                  <p className="mt-1.5 text-slate-700">{alert.evidenceSummary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 30 Students Credit Ranking + Click to Inspect Exact Formula */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 id="ranking" tabIndex={-1} className="text-sm font-semibold text-slate-900">
                  履约率与信用榜 · 选择同学查看明细
                </h2>
                <p className="text-xs text-slate-500">
                  任意点击一位同学，下方展开该同学完全透明的逐项加减分明细
                </p>
              </div>
            </div>

            {selectedStudent && (
              <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-indigo-600" />
                    <strong className="text-sm text-indigo-950">
                      {selectedStudent.studentName}（{selectedStudent.tuntunName}）信用分验算明细
                    </strong>
                    {selectedStudent.flaggedRuleCodes.length > 0 && (
                      <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        命中刷分风控 -{selectedStudent.cheatPenalty}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-lg font-bold text-indigo-700">
                    {selectedStudent.finalScore.toFixed(1)} 分
                  </span>
                </div>
                <div className="mt-2 rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-slate-800 ring-1 ring-indigo-100">
                  {selectedStudent.formulaExpression}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-600 sm:grid-cols-4">
                  <div>有效接单：{selectedStudent.validHelperOrders} 单</div>
                  <div>履约率：{Math.round(selectedStudent.fulfillmentRate * 100)}%</div>
                  <div>好评率：{Math.round(selectedStudent.goodReviewRate * 100)}%</div>
                  <div>不同互助对象：{selectedStudent.uniqueValidPartners} 人</div>
                </div>
              </div>
            )}

            <div className="max-h-[360px] overflow-y-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[11px] text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">排名 &amp; 同学</th>
                    <th className="px-2 py-2 text-right font-medium">有效单</th>
                    <th className="px-2 py-2 text-right font-medium">履约率</th>
                    <th className="px-2 py-2 text-right font-medium">风控标记</th>
                    <th className="px-3 py-2 text-right font-medium">实时信用分</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.studentCredits.map((stu, idx) => {
                    const active = selectedStudent?.studentId === stu.studentId;
                    return (
                      <tr
                        key={stu.studentId}
                        onClick={() => setSelectedStudent(stu)}
                        className={`cursor-pointer transition ${
                          active
                            ? "bg-indigo-50/70"
                            : stu.flaggedRuleCodes.length > 0
                            ? "bg-rose-50/40 hover:bg-rose-50"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="w-5 font-mono text-[11px] text-slate-400">
                              #{idx + 1}
                            </span>
                            <span
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{ backgroundColor: stu.avatarBg }}
                            >
                              {stu.studentName.slice(0, 1)}
                            </span>
                            <span className="font-semibold text-slate-800">{stu.studentName}</span>
                            <span className="text-[10px] text-slate-400">{stu.studentId}</span>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-slate-600">
                          {stu.validReviewedOrders}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-slate-700">
                          {Math.round(stu.fulfillmentRate * 100)}%
                        </td>
                        <td className="px-2 py-2 text-right">
                          {stu.flaggedRuleCodes.length > 0 ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                              刷分嫌疑 ({stu.flaggedOrderCount}单)
                            </span>
                          ) : (
                            <span className="text-[11px] text-emerald-600">正常</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold tabular-nums text-slate-900">
                          {stu.finalScore.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 5 cols: Mutual Review Form + Linked #13 Settled Orders */}
        <div className="space-y-5 lg:col-span-5">
          {/* Linked #13 settled orders */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-2.5 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                选择已放款订单
              </h2>
            </div>
            <div className="space-y-2">
              {report.pendingEscrowOrdersForReview.length === 0 && (
                <p className="text-xs text-slate-500">暂无 #13 已放款订单。</p>
              )}
              {report.pendingEscrowOrdersForReview.map((ord) => (
                <div
                  key={ord.orderId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      <span className="mr-1.5 font-mono text-sky-700">{ord.orderId}</span>
                      {ord.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      发单 {ord.requesterName} → 接单 {ord.helperName} · {formatYuan(ord.amountCents)} 积分
                    </div>
                  </div>
                  {ord.alreadyReviewed ? (
                    <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                      已互评 ✓
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setLinkedOrderId(ord.orderId);
                        setRequesterId(ord.requesterId);
                        setHelperId(ord.helperId);
                        setCategory(ord.category);
                        setComment(`订单 ${ord.orderId} 顺利放款，${ord.helperName} 准时送达非常靠谱！`);
                      }}
                      className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    >
                      去互评
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Mutual Review Submission Form */}
          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />
                <h2 id="reviews" tabIndex={-1} className="text-sm font-semibold text-slate-900">
                  双方互评
                </h2>
              </div>
              {linkedOrderId && (
                <span className="rounded-md bg-sky-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-800">
                  联动 {linkedOrderId}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">发单方</span>
                <select
                  value={requesterId}
                  onChange={(e) => setRequesterId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {report.studentCredits.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.studentId} {s.studentName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">接单方</span>
                <select
                  value={helperId}
                  onChange={(e) => setHelperId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {report.studentCredits.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.studentId} {s.studentName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-xs font-medium text-slate-600">发单方给接单方打分</span>
                <select
                  value={reqRating}
                  onChange={(e) => setReqRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {"★".repeat(n)} {n} 星
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600">接单方给发单方打分</span>
                <select
                  value={helpRating}
                  onChange={(e) => setHelpRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {"★".repeat(n)} {n} 星
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={onTime}
                onChange={(e) => setOnTime(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              接单方按约定时间准时送达（取消勾选将触发履约率下降与迟到 -2 分）
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">互评内容</span>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              提交双方互评并按公开规则重算信用分
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
