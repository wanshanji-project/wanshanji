// env.d.ts - 环境变量类型定义
declare namespace NodeJS {
  interface ProcessEnv {
    // 飞书配置
    FEISHU_APP_ID: string;
    FEISHU_APP_SECRET: string;
    FEISHU_APP_TOKEN: string;
    POLICY_TABLE_ID: string;
    
    // DeepSeek配置
    DEEPSEEK_API_KEY: string;
    
    // 环境
    NODE_ENV: 'development' | 'production' | 'test';
  }
}