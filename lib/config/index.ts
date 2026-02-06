// lib/config/index.ts
/**
 * 配置文件
 */

// 飞书配置
export const FEISHU_CONFIG = {
  appId: process.env.FEISHU_APP_ID || 'cli_a9e4f4f487b9dbcc',
  appSecret: process.env.FEISHU_APP_SECRET || '',
  appToken: process.env.FEISHU_APP_TOKEN || 'GS7jbPzQbanzVLs9GbDcRcxJnxg',
  policyTableId: process.env.POLICY_TABLE_ID || 'tblXCJC67eFniJv1',
  simulateMode: process.env.FEISHU_SIMULATE_MODE === 'true',
};

// DeepSeek配置
export const DEEPSEEK_CONFIG = {
  apiKey: process.env.DEEPSEEK_API_KEY || '',
  apiUrl: 'https://api.deepseek.com/v1/chat/completions',
  defaultModel: 'deepseek-chat',
  maxTokens: 2000,
  temperature: 0.3,
};

// 机器人配置
export const BOT_CONFIG = {
  verificationToken: process.env.FEISHU_BOT_VERIFICATION_TOKEN || 'wanshanji_test_token_20240205',
  encryptKey: process.env.FEISHU_BOT_ENCRYPT_KEY || '',
  encryptEnabled: process.env.FEISHU_BOT_ENCRYPT_ENABLED === 'true',
};

// 成本控制配置
export const COST_CONFIG = {
  maxMonthlyCost: Number(process.env.MAX_AI_COST_MONTHLY) || 30,
  costPer1KTokens: 0.01,
  enableSmartRouting: process.env.ENABLE_SMART_ROUTING === 'true',
};

// 混合模式配置
export const HYBRID_CONFIG = {
  // 重要关键词（触发AI处理）
  importantKeywords: [
    '增值税', '企业所得税', '个人所得税', '税务筹划', '税务风险',
    '合规', '法律', '政策', '法规', '股权', '信托', '风险',
    '紧急', '重要', '必须', '立即', '关键'
  ],
  
  // 简单处理关键词
  normalKeywords: [
    '日常', '办公', '行政', '会议', '沟通', '团队', '管理',
    '培训', '学习', '分享', '经验', '建议', '提醒'
  ],
  
  // AI处理阈值
  aiThresholds: {
    minLength: 50,      // 最小长度
    maxLength: 1000,    // 最大长度
    questionWeight: 2,  // 问句权重
  }
};
