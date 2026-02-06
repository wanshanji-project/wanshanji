// scripts/test-feishu-write-simple.js
require('dotenv').config({ path: '.env.local' });

console.log('🧪 飞书写入简化测试...');
console.log('======================');

// 读取配置
const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;
const FEISHU_APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const POLICY_TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('配置检查:');
console.log('- APP_ID:', FEISHU_APP_ID);
console.log('- APP_TOKEN:', FEISHU_APP_TOKEN ? FEISHU_APP_TOKEN.substring(0, 10) + '...' : '未设置');
console.log('- TABLE_ID:', POLICY_TABLE_ID);

// 1. 获取访问令牌
async function getAccessToken() {
  try {
    console.log('\n1. 获取访问令牌...');
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: FEISHU_APP_ID,
        app_secret: FEISHU_APP_SECRET
      })
    });

    const data = await response.json();
    if (data.code === 0) {
      console.log('✅ 令牌获取成功');
      return data.tenant_access_token;
    } else {
      console.error('❌ 令牌获取失败:', data.msg);
      return null;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return null;
  }
}

// 2. 尝试写入最简单的记录
async function testSimpleWrite(accessToken) {
  try {
    console.log('\n2. 尝试写入最简单的记录...');
    
    // 最简单的一个字段
    const simpleRecord = {
      fields: {
        'policy_id': `SIMPLE_TEST_${Date.now()}`
      }
    };
    
    console.log('写入数据:', JSON.stringify(simpleRecord, null, 2));
    
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(simpleRecord)
      }
    );

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));

    if (data.code === 0) {
      console.log('🎉 写入成功！');
      console.log('记录ID:', data.data?.records?.[0]?.record_id);
      return true;
    } else {
      console.error('❌ 写入失败:', data.msg);
      console.error('错误码:', data.code);
      
      if (data.code === 91403) {
        console.error('\n🔍 问题分析:');
        console.error('- 错误码91403表示"权限不足"');
        console.error('- 当前应用可能只有 bitable:app:readonly 权限（只读）');
        console.error('- 需要 bitable:app 权限（读写）');
        console.error('\n💡 解决方案:');
        console.error('1. 在飞书开放平台检查权限管理');
        console.error('2. 确保 bitable:app 权限已开通');
        console.error('3. 如果已开通，创建新版本并发布');
        console.error('4. 在工作台更新应用');
      } else if (data.code === 1254047) {
        console.error('可能原因: 表格ID错误或字段不存在');
      }
      
      return false;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return false;
  }
}

// 主函数
async function main() {
  console.log('开始飞书写入权限测试...\n');
  
  const accessToken = await getAccessToken();
  if (!accessToken) {
    console.error('无法获取访问令牌，测试终止');
    return;
  }
  
  await testSimpleWrite(accessToken);
}

// 运行测试
main();