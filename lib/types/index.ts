// lib/types/index.ts
/**
 * B1核心数据模型类型定义
 */

// 政策法规表
export interface PolicyRecord {
  policy_id: string;
  title: string;
  issuing_body: string;
  issue_date: string;
  effective_date: string;
  expiry_date: string;
  full_text: string;
  plain_language_summary: string;
  tags: string;
  status: '草稿' | '已发布' | '已归档';
  source_type?: string;
  audio_transcript?: string;
}

// 风险点表
export interface RiskRecord {
  risk_id: string;
  risk_name: string;
  description: string;
  probability: number;
  impact: number;
  category: string;
}

// 案例表
export interface CaseRecord {
  case_id: string;
  virtual_company_name: string;
  storyline: string;
  loss_amount: number;
  related_risk_ids: string;
  source_links: string;
}

// 主题表
export interface TopicRecord {
  topic_id: string;
  week_num: number;
  catchy_title: string;
  core_pain_point: string;
  mece_analysis: string;
  status: string;
}

// 工具模块表
export interface ToolModuleRecord {
  module_id: string;
  module_name: string;
  tool_type: string;
  content_template: string;
  applicable_risk_ids: string;
  framework_used: string;
}

// 思维框架表
export interface FrameworkRecord {
  framework_id: string;
  framework_name: string;
  description: string;
  application_rules: string;
  input_template: string;
  output_template: string;
}

// 关系表
export interface RelationshipRecord {
  relationship_id: string;
  policy_id?: string;
  risk_id?: string;
  case_id?: string;
  topic_id?: string;
  relationship_type: string;
}
