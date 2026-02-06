// app/api/ingest/voice/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { analyzeTextWithDeepSeek } from '@/lib/services/deepseek-service';
import { addPolicyRecord } from '@/lib/services/feishu-service';

// 生成唯一的policy_id
function generatePolicyId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `P${timestamp}${random}`;
}

export async function POST(request: NextRequest) {
  try {
    console.log('开始处理语音录入请求...');

    // 1. 获取表单数据
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;
    const isTest = formData.get('isTest') === 'true';

    if (!audioFile && !isTest) {
      return NextResponse.json(
        { error: '未提供音频文件' },
        { status: 400 }
      );
    }

    console.log(`收到音频文件: ${audioFile?.name} ${audioFile?.type} ${audioFile?.size}`);

    // 2. 语音转文字（模拟或真实）
    let transcript = '';
    if (isTest) {
      // 测试模式：使用固定的测试文本
      transcript = '最近很多老板在讨论家族信托的税务问题，实际上家族信托如果结构设计不当，可能会面临个人所得税和企业所得税的双重征税风险。';
      console.log('测试模式：使用模拟转写文本');
    } else {
      // 真实模式：这里应该调用语音转文字API
      // 目前先使用模拟文本
      transcript = '这是模拟的语音转文字结果。在实际版本中，这里应该调用Whisper或其它语音转文字API。';
      console.log('真实录音模式：暂时使用模拟转写');
    }

    console.log('语音转写结果:', transcript);

    // 3. 调用DeepSeek分析文本
    console.log('调用DeepSeek分析文本...');
    console.log('分析文本长度:', transcript.length);

    const analysisResult = await analyzeTextWithDeepSeek(transcript);
    console.log('DeepSeek分析成功:', analysisResult);

    // 解析AI返回的JSON内容
    let aiParsed: { summary: string; tags: string[]; [key: string]: any };
    try {
      aiParsed = JSON.parse(analysisResult.content);
    } catch (error) {
      console.error('解析AI返回的JSON失败:', error);
      // 如果解析失败，使用默认值
      aiParsed = {
        summary: analysisResult.content.substring(0, 100),
        tags: ['未分类'],
      };
    }

    // 4. 准备保存到飞书的数据
    const policyData = {
      policy_id: generatePolicyId(),
      title: `语音录入：${aiParsed.summary.substring(0, 50)}...`,
      issuing_body: '用户语音录入',
      issue_date: new Date().toISOString().split('T')[0], // 格式：YYYY-MM-DD
      effective_date: new Date().toISOString().split('T')[0],
      expiry_date: '',
      full_text: transcript,
      plain_language_summary: aiParsed.summary,
      tags: aiParsed.tags.join(','),
      status: '草稿' as const, // 使用字面量类型
      source_type: '语音录入',
      audio_transcript: transcript,
    };

    console.log('DeepSeek分析结果（解析后）:', aiParsed);

    // 5. 保存到飞书多维表格
    console.log('保存到飞书多维表格...');

    try {
      // 使用addPolicyRecord方法
      const result = await addPolicyRecord(policyData);

      console.log('保存成功，返回结果', result);

      return NextResponse.json({
        success: true,
        message: '语音分析完成并已保存',
        data: {
          transcript,
          analysis: aiParsed,
          recordId: result.record_id, // 直接使用record_id
        }
      });

    } catch (feishuError: any) {
      console.error('飞书保存失败:', feishuError);

      // 即使在模拟模式下，我们也返回成功，但标记为模拟
      const isSimulate = process.env.FEISHU_SIMULATE_MODE === 'true';

      return NextResponse.json({
        success: isSimulate, // 模拟模式下返回"成功"
        simulated: isSimulate,
        message: isSimulate
          ? '模拟模式：数据未实际保存到飞书（已在控制台打印）'
          : `保存到飞书失败: ${feishuError.message}`,
        data: {
          transcript,
          analysis: aiParsed,
          policyData,
        }
      });
    }

  } catch (error: any) {
    console.error('语音处理API错误:', error);
    return NextResponse.json(
      {
        error: '处理语音录入时发生错误',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

// 添加GET方法用于测试
export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: '语音录入API正常运行',
    endpoint: '/api/ingest/voice',
    methods: ['POST', 'GET'],
    parameters: {
      POST: {
        audio: '音频文件 (FormData)',
        isTest: 'boolean (可选，用于测试)'
      }
    }
  });
}
