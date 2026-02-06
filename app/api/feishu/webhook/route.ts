// app/api/feishu/webhook/route.ts
// 飞书机器人Webhook API - 混合模式版本

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { processContent } from "@/lib/bot-core";

// 飞书机器人配置
const FEISHU_BOT_VERIFICATION_TOKEN = process.env.FEISHU_BOT_VERIFICATION_TOKEN || "wanshanji_test_token_20240205";

// 成本监控
interface CostMonitor {
  monthlyAiCost: number;
  monthlyRequestCount: number;
  maxMonthlyCost: number;
}

const costMonitor: CostMonitor = {
  monthlyAiCost: 0,
  monthlyRequestCount: 0,
  maxMonthlyCost: Number(process.env.MAX_AI_COST_MONTHLY) || 30, // 默认每月30元上限
};

// 每次AI调用估算成本（假设每1K tokens 0.01元）
const AI_COST_PER_1K_TOKENS = 0.01;

// 检查是否超出成本限制
function isCostExceeded(): boolean {
  return costMonitor.monthlyAiCost >= costMonitor.maxMonthlyCost;
}

// 估算成本并更新监控
function updateCostEstimation(tokensUsed: number = 0) {
  const cost = (tokensUsed / 1000) * AI_COST_PER_1K_TOKENS;
  costMonitor.monthlyAiCost += cost;
  costMonitor.monthlyRequestCount++;
}

// 签名验证
function verifySignature(
  timestamp: string,
  nonce: string,
  signature: string,
  bodyText: string
): boolean {
  const token = FEISHU_BOT_VERIFICATION_TOKEN;
  const str = timestamp + nonce + token + bodyText;
  const sha1 = crypto.createHash("sha1");
  sha1.update(str);
  const calculatedSignature = sha1.digest("hex");
  return calculatedSignature === signature;
}

// 处理飞书消息
async function handleFeishuMessage(message: any, sender: any) {
  try {
    console.log("🔄 开始处理飞书消息");

    // 提取消息内容
    let rawContent = "";
    const messageType = message.message_type;

    if (messageType === "text") {
      try {
        const content = JSON.parse(message.content);
        rawContent = content.text || "";
      } catch {
        rawContent = message.content || "";
      }
    } else {
      rawContent = `[${messageType}类型消息]`;
    }

    if (!rawContent || rawContent.trim() === "") {
      console.log("⚠️ 消息内容为空");
      return { success: false, message: "消息内容为空" };
    }

    console.log(`📩 收到消息: ${rawContent.substring(0, 100)}${rawContent.length > 100 ? "..." : ""}`);

    // 检查成本限制
    const costExceeded = isCostExceeded();
    if (costExceeded) {
      console.log(`💰 成本已达上限 (${costMonitor.monthlyAiCost.toFixed(2)}元)，强制使用简单处理`);
    }

    // 处理内容（使用混合模式）
    const options = costExceeded ? { forceSimple: true } : {};
    const result = await processContent(rawContent, options);

    // 更新成本监控
    if (result.cost?.tokensUsed) {
      updateCostEstimation(result.cost.tokensUsed);
    }

    // 记录处理结果
    console.log(`✅ 处理完成: ${result.result.success ? "成功" : "失败"}`);
    console.log(`   路由决策: ${result.routing.reason}`);
    console.log(`   使用AI: ${result.routing.useAI}`);
    if (result.cost?.tokensUsed) {
      console.log(`   Token使用: ${result.cost.tokensUsed}`);
    }

    return {
      success: result.result.success,
      summary: result.result.summary,
      tags: result.result.tags,
      type: result.result.type,
      useAI: result.routing.useAI,
    };

  } catch (error) {
    console.error("❌ 处理飞书消息失败:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "未知错误",
    };
  }
}

// 主POST处理函数
export async function POST(request: NextRequest) {
  try {
    console.log("🟢 收到飞书Webhook请求");

    // 获取请求头
    const timestamp = request.headers.get("X-Lark-Request-Timestamp") || "";
    const nonce = request.headers.get("X-Lark-Request-Nonce") || "";
    const signature = request.headers.get("X-Lark-Signature") || "";

    // 读取请求体
    const bodyText = await request.text();
    console.log("📨 请求体长度:", bodyText.length);

    // 验证签名（如果提供了签名）
    if (timestamp && nonce && signature) {
      const isValid = verifySignature(timestamp, nonce, signature, bodyText);
      if (!isValid) {
        console.error("❌ 签名验证失败");
        return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
      }
      console.log("✅ 签名验证通过");
    }

    // 解析请求体
    let parsedBody;
    try {
      parsedBody = JSON.parse(bodyText);
    } catch (error) {
      console.error("❌ JSON解析失败:", error);
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    console.log("📋 请求类型:", parsedBody.type || "event_callback");

    // 1. URL验证处理
    if (parsedBody.type === "url_verification") {
      console.log("🔗 处理URL验证请求");
      const { challenge, token } = parsedBody;

      if (token && token !== FEISHU_BOT_VERIFICATION_TOKEN) {
        console.warn("⚠️ URL验证token不匹配");
      }

      console.log("✅ URL验证成功");
      return NextResponse.json({ challenge });
    }

    // 2. 事件回调处理
    if (parsedBody.type === "event_callback") {
      console.log("📩 处理事件回调");
      const event = parsedBody.event;

      if (event.type === "im.message.receive_v1") {
        // 异步处理消息（立即响应飞书，避免超时）
        handleFeishuMessage(event.message, event.sender).catch((error) => {
          console.error("❌ 异步处理消息失败:", error);
        });

        return NextResponse.json({
          code: 0,
          msg: "success",
          data: { received: true },
        });
      }
    }

    // 3. 未知请求类型
    console.log("⚠️ 未知请求类型");
    return NextResponse.json({
      code: 1,
      msg: "unknown_request_type",
      data: null,
    }, { status: 400 });

  } catch (error) {
    console.error("❌ 处理Webhook时出错:", error);
    return NextResponse.json({
      code: 2,
      msg: "internal_error",
      error: error instanceof Error ? error.message : "未知错误",
    }, { status: 500 });
  }
}

// GET方法：健康检查和状态监控
export async function GET(request: NextRequest) {
  const url = new URL(request.url);

  // 健康检查
  if (url.searchParams.get("health") === "check") {
    return NextResponse.json({
      status: "healthy",
      service: "feishu-webhook",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      cost_monitoring: {
        monthly_ai_cost: costMonitor.monthlyAiCost.toFixed(4),
        monthly_request_count: costMonitor.monthlyRequestCount,
        cost_limit: costMonitor.maxMonthlyCost,
        cost_exceeded: isCostExceeded(),
      },
      configuration: {
        simulate_mode: process.env.FEISHU_SIMULATE_MODE === "true",
        smart_routing: process.env.ENABLE_SMART_ROUTING === "true",
        bot_token_configured: !!process.env.FEISHU_BOT_VERIFICATION_TOKEN,
        bot_name: "万山纪合规助手",
      },
    });
  }

  // 状态页面
  return NextResponse.json({
    status: "ok",
    service: "万山纪飞书机器人Webhook API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    endpoints: {
      webhook: "POST /api/feishu/webhook",
      health_check: "GET /api/feishu/webhook?health=check",
    },
    features: [
      "URL验证支持",
      "飞书消息接收",
      "智能路由（混合模式）",
      "成本监控与控制",
      "健康检查",
    ],
  });
}
