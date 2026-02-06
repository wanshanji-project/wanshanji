// scripts/test-app-permission.js
require('dotenv').config({ path: '.env.local' });

console.log('🔐 应用身份权限测试');
console.log('===================\n');

const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;

console.log('配置:');
console.log('- APP_ID:', FEISHU_APP_ID);
console.log('- APP_SECRET:', FEISHU_APP_SECRET ? '已设置' : '未设置');

// 1. 获取应用访问令牌
async function getAppAccessToken() {
  try {
    console.log('\n1. 获取应用访问令牌...');
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/app_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: FEISHU_APP_ID,
        app_secret: FEISHU_APP_SECRET
      })
    });

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));
    
    if (data.code === 0) {
      console.log('✅ 应用访问令牌获取成功');
      return data.app_access_token;
    } else {
      console.error('❌ 应用访问令牌获取失败:', data.msg);
      return null;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return null;
  }
}

// 2. 获取租户访问令牌
async function getTenantAccessToken() {
  try {
    console.log('\n2. 获取租户访问令牌...');
    const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: FEISHU_APP_ID,
        app_secret: FEISHU_APP_SECRET
      })
    });

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));
    
    if (data.code === 0) {
      console.log('✅ 租户访问令牌获取成功');
      return {
        token: data.tenant_access_token,
        expire: data.expire
      };
    } else {
      console.error('❌ 租户访问令牌获取失败:', data.msg);
      return null;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return null;
  }
}

// 3. 检查应用权限
async function checkAppPermissions(tenantToken) {
  try {
    console.log('\n3. 检查应用权限...');
    
    // 检查应用自身信息
    const response = await fetch('https://open.feishu.cn/open-apis/application/v3/applications/me', {
      headers: {
        'Authorization': `Bearer ${tenantToken}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    console.log('应用信息响应:', JSON.stringify(data, null, 2));
    
    if (data.code === 0) {
      console.log('✅ 应用信息获取成功');
      console.log('- 应用名称:', data.data.app.name);
      console.log('- 应用版本:', data.data.app.version?.version || '未知');
      console.log('- 应用状态:', data.data.app.status);
      return true;
    } else {
      console.error('❌ 应用信息获取失败:', data.msg);
      return false;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return false;
  }
}

// 4. 测试不同的API端点
async function testApiEndpoints(tenantToken) {
  console.log('\n4. 测试API端点权限...');
  
  const FEISHU_APP_TOKEN = process.env.FEISHU_APP_TOKEN;
  const POLICY_TABLE_ID = process.env.POLICY_TABLE_ID;
  
  const endpoints = [
    {
      name: '获取应用表格列表',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables`,
      method: 'GET'
    },
    {
      name: '获取表格字段',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/fields`,
      method: 'GET'
    },
    {
      name: '读取表格记录',
      url: `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/records?page_size=1`,
      method: 'GET'
    }
  ];
  
  for (const endpoint of endpoints) {
    console.log(`\n测试: ${endpoint.name}`);
    console.log(`URL: ${endpoint.url}`);
    
    try {
      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: {
          'Authorization': `Bearer ${tenantToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      console.log(`响应码: ${data.code}`);
      console.log(`响应消息: ${data.msg}`);
      
      if (data.code === 0) {
        console.log(`✅ ${endpoint.name} 成功`);
      } else if (data.code === 91403) {
        console.log(`❌ ${endpoint.name} 权限不足`);
      }
    } catch (error) {
      console.log(`❌ 请求错误: ${error.message}`);
    }
  }
}

// 主函数
async function main() {
  console.log('开始应用身份权限测试...\n');
  
  // 获取两种令牌
  const appToken = await getAppAccessToken();
  const tenantTokenResult = await getTenantAccessToken();
  
  if (!tenantTokenResult) {
    console.error('无法获取租户访问令牌');
    return;
  }
  
  console.log(`\n租户令牌有效期: ${tenantTokenResult.expire}秒`);
  
  // 检查应用权限
  await checkAppPermissions(tenantTokenResult.token);
  
  // 测试API端点
  await testApiEndpoints(tenantTokenResult.token);
  
  console.log('\n' + '='.repeat(50));
  console.log('📋 测试完成');
  console.log('如果读取权限正常但写入权限失败，可能是:');
  console.log('1. bitable:app权限没有生效');
  console.log('2. 需要重新发布应用版本');
  console.log('3. 需要等待飞书权限同步（最多24小时）');
}

// 运行测试
main();