// lib/services/feishu-service.ts
/**
 * 飞书API服务
 */

import { FEISHU_CONFIG } from '../config';

// B1核心数据模型类型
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

// 飞书API响应
interface FeishuResponse {
  code: number;
  msg: string;
  data?: any;
}

// 获取飞书访问令牌
async function getAccessToken(): Promise<string> {
  if (FEISHU_CONFIG.simulateMode) {
    console.log('🔄 模拟模式：跳过访问令牌获取');
    return 'simulated_token';
  }

  try {
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        app_id: FEISHU_CONFIG.appId,
        app_secret: FEISHU_CONFIG.appSecret
      })
    });

    const data = await response.json();
    
    if (data.code !== 0) {
      throw new Error(`获取飞书访问令牌失败: ${data.msg}`);
    }

    return data.tenant_access_token;
  } catch (error) {
    console.error('❌ 获取飞书访问令牌失败:', error);
    throw error;
  }
}

// 创建政策记录
export async function createPolicyRecord(record: PolicyRecord): Promise<{ 
  success: boolean; 
  error?: string; 
  record_id?: string; 
  simulated?: boolean;
}> {
  if (FEISHU_CONFIG.simulateMode) {
    console.log('🔄 模拟模式：不实际写入飞书');
    console.log('📄 记录详情:', record);
    return { 
      success: true, 
      record_id: `simulated_${Date.now()}`,
      simulated: true 
    };
  }

  try {
    const accessToken = await getAccessToken();
    
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          fields: {
            policy_id: record.policy_id,
            title: record.title,
            issuing_body: record.issuing_body,
            issue_date: record.issue_date,
            effective_date: record.effective_date,
            expiry_date: record.expiry_date,
            full_text: record.full_text,
            plain_language_summary: record.plain_language_summary,
            tags: record.tags,
            status: record.status,
            source_type: record.source_type || '',
            audio_transcript: record.audio_transcript || ''
          }
        })
      }
    );

    const data = await response.json();
    
    if (data.code !== 0) {
      console.error('❌ 飞书API写入失败:', data.msg);
      return { 
        success: false, 
        error: data.msg 
      };
    }

    console.log('✅ 飞书记录创建成功:', data.data.record_id);
    return { 
      success: true, 
      record_id: data.data.record_id 
    };

  } catch (error) {
    console.error('❌ 飞书API调用失败:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '未知错误'
    };
  }
}

// 获取表格信息
export async function getTableInfo(): Promise<{ 
  success: boolean; 
  error?: string; 
  data?: any;
}> {
  if (FEISHU_CONFIG.simulateMode) {
    console.log('🔄 模拟模式：返回模拟表格信息');
    return { 
      success: true, 
      data: { 
        table_id: FEISHU_CONFIG.policyTableId,
        table_name: '政策法规表',
        fields: []
      }
    };
  }

  try {
    const accessToken = await getAccessToken();
    
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();
    
    if (data.code !== 0) {
      console.error('❌ 获取表格信息失败:', data.msg);
      return { 
        success: false, 
        error: data.msg 
      };
    }

    return { 
      success: true, 
      data: data.data 
    };

  } catch (error) {
    console.error('❌ 飞书API调用失败:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '未知错误'
    };
  }
}

// 为了兼容性，也导出addPolicyRecord
export const addPolicyRecord = createPolicyRecord;
