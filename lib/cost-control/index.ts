// lib/cost-control/index.ts
/**
 * 成本控制模块
 */

// 成本监控接口
export interface CostMonitor {
  monthlyAiCost: number;
  monthlyRequestCount: number;
  maxMonthlyCost: number;
}

// 默认成本监控实例
const costMonitor: CostMonitor = {
  monthlyAiCost: 0,
  monthlyRequestCount: 0,
  maxMonthlyCost: 30,
};

// 检查是否超出成本限制
export function checkCostLimit(): boolean {
  return costMonitor.monthlyAiCost >= costMonitor.maxMonthlyCost;
}

// 估算成本并更新监控
export function updateCostEstimation(tokensUsed: number = 0): number {
  const cost = (tokensUsed / 1000) * 0.01; // 假设每1K tokens成本0.01元
  costMonitor.monthlyAiCost += cost;
  costMonitor.monthlyRequestCount++;
  return cost;
}

// 获取当前成本状态
export function getCostStatus() {
  return {
    ...costMonitor,
    costExceeded: checkCostLimit(),
  };
}
