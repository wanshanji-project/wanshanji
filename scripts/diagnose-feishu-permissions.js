// scripts/diagnose-feishu-permissions.js
// 全面诊断飞书权限问题

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

// 飞书配置
const FEISHU_CONFIG = {
  appId: process.env.FEISHU_APP_ID,
  appSecret: process.env.FEISHU_APP_SECRET,
  appToken: process.env.FEISHU_APP_TOKEN,
  policyTableId: process.env.POLICY_TABLE_ID,
};

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

console.log(`${colors.blue}🚀 开始全面诊断飞书权限问题${colors.reset}`);
console.log('='.repeat(50));

// 1. 检查环境变量
console.log('1. 检查环境变量配置...');
const missingVars = [];
Object.entries(FEISHU_CONFIG).forEach(([key, value]) => {
  if (!value) {
    missingVars.push(key);
    console.log(`   ❌ ${key}: ${colors.red}未设置${colors.reset}`);
  } else {
    console.log(`   ✅ ${key}: ${colors.green}已设置 (${value.substring(0, 10)}...)${colors.reset}`);
  }
});

if (missingVars.length > 0) {
  console.log(`${colors.red}错误: 以下环境变量未设置: ${missingVars.join(', ')}${colors.reset}`);
  process.exit(1);
}

// 2. 获取 tenant_access_token
async function getTenantAccessToken() {
  console.log('\n2. 测试获取 tenant_access_token...');
  try {
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: FEISHU_CONFIG.appId,
        app_secret: FEISHU_CONFIG.appSecret,
      }),
    });

    const data = await response.json();
    
    if (data.code === 0) {
      console.log(`   ✅ 获取token成功: ${colors.green}${data.tenant_access_token.substring(0, 20)}...${colors.reset}`);
      console.log(`     过期时间: ${data.expire}秒`);
      return data.tenant_access_token;
    } else {
      console.log(`   ❌ 获取token失败: ${colors.red}${JSON.stringify(data)}${colors.reset}`);
      return null;
    }
  } catch (error) {
    console.log(`   ❌ 请求失败: ${colors.red}${error.message}${colors.reset}`);
    return null;
  }
}

// 3. 测试读取表格
async function testReadPermission(token) {
  console.log('\n3. 测试读取表格权限...');
  
  const readUrls = [
    {
      name: '获取应用信息',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}`
    },
    {
      name: '获取表格信息',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}`
    },
    {
      name: '读取记录',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}/records?page_size=1`
    }
  ];

  for (const test of readUrls) {
    try {
      const response = await fetch(test.url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      
      if (data.code === 0) {
        console.log(`   ✅ ${test.name}: ${colors.green}成功${colors.reset}`);
        if (test.name === '读取记录') {
          console.log(`      读取到 ${data.data?.items?.length || 0} 条记录`);
        }
      } else {
        console.log(`   ❌ ${test.name}: ${colors.red}失败 (错误码: ${data.code})${colors.reset}`);
        console.log(`      错误信息: ${data.msg}`);
        
        // 特殊处理常见错误
        if (data.code === 99991663) {
          console.log(`      ${colors.yellow}提示: 表格不存在或app_token错误${colors.reset}`);
        } else if (data.code === 99991664) {
          console.log(`      ${colors.yellow}提示: 无权限访问此表格${colors.reset}`);
        }
      }
    } catch (error) {
      console.log(`   ❌ ${test.name}: ${colors.red}请求失败 - ${error.message}${colors.reset}`);
    }
  }
}

// 4. 测试写入权限
async function testWritePermission(token) {
  console.log('\n4. 测试写入表格权限...');
  
  const testRecord = {
    fields: {
      policy_id: `TEST_${Date.now()}`,
      title: '权限测试记录',
      issuing_body: '权限诊断脚本',
      issue_date: new Date().toISOString().split('T')[0],
      effective_date: new Date().toISOString().split('T')[0],
      full_text: '这是权限测试记录，用于验证写入权限。',
      plain_language_summary: '测试写入权限',
      tags: '测试',
      status: '草稿',
      source_type: '测试',
      audio_transcript: '测试音频转录',
    }
  };

  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}/records`;

  try {
    console.log(`   测试写入数据: ${JSON.stringify(testRecord.fields.policy_id)}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: testRecord.fields }),
    });

    const data = await response.json();
    
    if (data.code === 0) {
      console.log(`   ✅ 写入测试: ${colors.green}成功${colors.reset}`);
      console.log(`      记录ID: ${data.data?.record?.record_id}`);
      
      // 测试删除这个记录（如果有权限）
      console.log(`   测试删除刚刚创建的记录...`);
      const deleteUrl = `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_CONFIG.appToken}/tables/${FEISHU_CONFIG.policyTableId}/records/${data.data?.record?.record_id}`;
      
      const deleteResponse = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      const deleteData = await deleteResponse.json();
      if (deleteData.code === 0) {
        console.log(`   ✅ 删除测试: ${colors.green}成功${colors.reset}`);
      } else {
        console.log(`   ⚠ 删除测试: ${colors.yellow}失败 (错误码: ${deleteData.code})${colors.reset}`);
        console.log(`      删除错误: ${deleteData.msg}`);
      }
      
    } else {
      console.log(`   ❌ 写入测试: ${colors.red}失败 (错误码: ${data.code})${colors.reset}`);
      console.log(`      错误信息: ${data.msg}`);
      
      // 详细分析91403错误
      if (data.code === 91403) {
        console.log(`\n${colors.yellow}📌 91403 错误详细分析:${colors.reset}`);
        console.log(`  1. 检查应用是否开通了 'bitable:app' 权限`);
        console.log(`  2. 检查应用是否已发布最新版本`);
        console.log(`  3. 检查应用是否已安装到企业`);
        console.log(`  4. 检查表格是否已分享给应用（添加应用为协作者）`);
        console.log(`  5. 等待权限同步（可能需要10-30分钟）`);
        
        console.log(`\n${colors.blue}🔧 建议的解决步骤:${colors.reset}`);
        console.log(`  A. 登录飞书开放平台 -> 权限管理 -> 确认bitable:app已开通`);
        console.log(`  B. 版本管理与发布 -> 创建新版本1.0.4 -> 发布`);
        console.log(`  C. 在飞书多维表格中，点击"分享" -> 添加应用为协作者`);
        console.log(`  D. 在工作台重新打开应用`);
      }
    }
  } catch (error) {
    console.log(`   ❌ 写入测试请求失败: ${colors.red}${error.message}${colors.reset}`);
  }
}

// 5. 检查应用在飞书开放平台的状态
function checkOpenPlatformStatus() {
  console.log(`\n5. 飞书开放平台状态检查${colors.reset}`);
  console.log(`   📌 请手动检查以下内容:`);
  console.log(`   1. 登录飞书开放平台: https://open.feishu.cn/app`);
  console.log(`   2. 进入应用 ${FEISHU_CONFIG.appId}`);
  console.log(`   3. 检查"权限管理" -> 搜索"bitable:app" -> 确认状态为"已开通"`);
  console.log(`   4. 检查"版本管理与发布" -> 最新版本应为"已发布"状态`);
  console.log(`   5. 检查"安全设置" -> "IP白名单"是否限制（建议暂时关闭）`);
  console.log(`   6. 检查"凭证与基础信息" -> 确认App ID和App Secret正确`);
}

// 6. 检查表格分享设置
function checkTableSharing() {
  console.log(`\n6. 多维表格分享设置检查${colors.reset}`);
  console.log(`   📌 请手动检查以下内容:`);
  console.log(`   1. 在飞书中打开"万山纪核心数据库"多维表格`);
  console.log(`   2. 点击右上角"分享"按钮`);
  console.log(`   3. 查看"已分享给"列表`);
  console.log(`   4. 如果没有看到应用，点击"添加协作者"`);
  console.log(`   5. 搜索应用名称"WanShanJi知识库系统"或应用ID"${FEISHU_CONFIG.appId}"`);
  console.log(`   6. 添加并设置为"可编辑"权限`);
  console.log(`   7. 保存设置`);
}

// 主函数
async function main() {
  console.log(`应用ID: ${FEISHU_CONFIG.appId}`);
  console.log(`应用Token: ${FEISHU_CONFIG.appToken}`);
  console.log(`表格ID: ${FEISHU_CONFIG.policyTableId}`);
  
  const token = await getTenantAccessToken();
  
  if (token) {
    await testReadPermission(token);
    await testWritePermission(token);
  }
  
  checkOpenPlatformStatus();
  checkTableSharing();
  
  console.log(`\n${colors.green}✅ 诊断完成${colors.reset}`);
  console.log('='.repeat(50));
}

// 运行诊断
main().catch(error => {
  console.error(`${colors.red}诊断过程中出现错误: ${error.message}${colors.reset}`);
  process.exit(1);
});