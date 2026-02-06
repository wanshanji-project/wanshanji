// scripts/test-write-ultimate.js
require('dotenv').config({ path: '.env.local' });

console.log('🎯 飞书写入终极测试');
console.log('===================\n');

// 读取配置
const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;
const FEISHU_APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const POLICY_TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('配置检查:');
console.log('- APP_ID:', FEISHU_APP_ID);
console.log('- APP_TOKEN:', FEISHU_APP_TOKEN ? FEISHU_APP_TOKEN.substring(0, 10) + '...' : '未设置');
console.log('- TABLE_ID:', POLICY_TABLE_ID);
console.log('- 当前时间:', new Date().toISOString());

// 获取访问令牌
async function getAccessToken() {
  try {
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

// 测试写入 - 最简化的版本
async function testUltimateWrite(accessToken) {
  console.log('\n测试写入权限...');
  
  // 最简单的记录 - 只包含主键
  const record = {
    fields: {
      'policy_id': `ULTIMATE_TEST_${Date.now()}`
    }
  };
  
  console.log('写入数据:', JSON.stringify(record, null, 2));
  
  try {
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(record)
      }
    );

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));
    
    if (data.code === 0) {
      console.log('\n🎉 写入成功！权限问题已解决！');
      console.log('记录ID:', data.data?.records?.[0]?.record_id);
      return true;
    } else {
      console.error('\n❌ 写入失败:', data.msg);
      console.error('错误码:', data.code);
      
      // 详细分析
      if (data.code === 91403) {
        console.error('\n🔍 权限问题分析:');
        console.error('虽然 bitable:app 权限已开通，但可能因为以下原因未生效:');
        console.error('1. 应用版本没有正确更新到工作台');
        console.error('2. 权限缓存没有刷新');
        console.error('3. 需要重新登录飞书账号');
        console.error('4. 飞书服务端同步延迟');
        
        console.error('\n💡 终极解决方案:');
        console.error('1. 在飞书工作台完全卸载应用');
        console.error('2. 退出飞书客户端（完全关闭）');
        console.error('3. 重新登录飞书');
        console.error('4. 重新安装应用');
        console.error('5. 等待5-10分钟让权限完全生效');
      }
      
      return false;
    }
  } catch (error) {
    console.error('请求错误:', error.message);
    return false;
  }
}

// 主函数
async function main() {
  console.log('开始飞书写入终极测试...\n');
  
  const accessToken = await getAccessToken();
  if (!accessToken) {
    console.error('无法获取访问令牌');
    return;
  }
  
  await testUltimateWrite(accessToken);
}

// 运行测试
main();