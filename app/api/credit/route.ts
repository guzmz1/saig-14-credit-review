import { NextResponse } from "next/server";
import { loadDatabase, saveDatabase } from "@/lib/db";
import {
  analyzeCreditAndFraud,
  injectFraudTestCase,
  submitMutualReview,
} from "@/lib/credit-engine";
import type { CheatPatternTag, TaskCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = loadDatabase();
  const report = analyzeCreditAndFraud(db);
  return NextResponse.json({ ok: true, report });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: string;
      linkedEscrowOrderId?: string;
      requesterId?: string;
      helperId?: string;
      category?: TaskCategory;
      amountCents?: number;
      requesterRating?: number;
      helperRating?: number;
      comment?: string;
      onTime?: boolean;
      durationMinutes?: number;
      ruleCode?: Exclude<CheatPatternTag, "NORMAL">;
    };

    const db = loadDatabase();

    if (body.action === "review") {
      if(typeof body.onTime!=="boolean"||!Number.isInteger(body.helperRating)||!Number.isInteger(body.requesterRating))throw Error("请完成双方评价");
      if(body.linkedEscrowOrderId && db.meal?.order===body.linkedEscrowOrderId && db.meal.phase!=='done'){
        throw Error('请在「帮我带饭」中完成当前订单的双方互评。')
      }
      const record = submitMutualReview(db, {
        linkedEscrowOrderId: body.linkedEscrowOrderId,
        requesterId: body.requesterId ?? "",
        helperId: body.helperId ?? "",
        category: body.category ?? "带饭",
        amountCents: Number(body.amountCents ?? 800),
        requesterRating: Number(body.requesterRating ?? 5),
        helperRating: Number(body.helperRating ?? 5),
        comment: body.comment ?? "",
        onTime: body.onTime !== false,
        durationMinutes: Number(body.durationMinutes ?? 18),
      });
      saveDatabase(db);
      return NextResponse.json({
        ok: true,
        record,
        message: `互评提交成功（${record.id}），双方履约率与实时信用分已按公开规则刷新！`,
        report: analyzeCreditAndFraud(db),
      });
    }

    if (body.action === "inject_fraud") {
      const ruleCode = body.ruleCode ?? "FLASH_COMPLETE";
      const message = injectFraudTestCase(db, ruleCode);
      saveDatabase(db);
      return NextResponse.json({
        ok: true,
        message,
        report: analyzeCreditAndFraud(db),
      });
    }

    return NextResponse.json({ ok: false, error: "未知操作" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "信用模块请求失败" },
      { status: 400 }
    );
  }
}
