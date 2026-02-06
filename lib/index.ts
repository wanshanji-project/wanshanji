// lib/index.ts
/**
 * 万山纪项目主入口文件
 * 统一导出所有模块，避免循环依赖
 */

// 导出B1核心数据模型类型
export type { 
  PolicyRecord, 
  RiskRecord, 
  CaseRecord, 
  TopicRecord, 
  ToolModuleRecord,
  FrameworkRecord,
  RelationshipRecord 
} from './types';

// 导出配置
export { 
  FEISHU_CONFIG, 
  DEEPSEEK_CONFIG, 
  BOT_CONFIG,
  COST_CONFIG,
  HYBRID_CONFIG 
} from './config';

// 导出服务
export { 
  analyzeTextWithAI,
  analyzeTextWithDeepSeek
} from './services/deepseek-service';

export { 
  addPolicyRecord,
  createPolicyRecord,
  getTableInfo
} from './services/feishu-service';

// 导出机器人核心
export { 
  processContent,
  batchProcessContents,
  healthCheck as botCoreHealthCheck
} from './bot-core';

// 导出成本控制
export type { CostMonitor } from './cost-control';
export { 
  checkCostLimit,
  updateCostEstimation,
  getCostStatus
} from './cost-control';

// 导出工具函数
export { 
  generatePolicyId,
  formatDate,
  validateContent,
  extractKeywords
} from './utils';

// 版本信息
export const VERSION = '1.0.0';
export const PROJECT_NAME = '万山纪财税法合规智能系统';
