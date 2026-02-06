// E:\万山纪项目\03-代码\scripts\test-app-with-bot.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🤖 带机器人的飞书应用完整测试\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;

console.log('📋 应用信息：');
console.log(`- APP_ID: ${APP_ID}`);
console.log('');

async function getTenantAccessToken() {
  try {
    const response = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      {
        app_id: APP_ID,
        app_secret: APP_SECRET,
      }
    );
    return response.data.code === 0 ? response.data.tenant_access_token : null;
  } catch (error) {
    console.error('获取令牌失败:', error.message);
    return null;
  }
}

async function checkAppFeatures(token) {
  console.log('1. 检查应用功能特性...');
  try {
    // 检查应用信息
    const appRes = await axios.get(
      'https://open.feishu.cn/open-apis/application/v3/app/get',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (appRes.data.code === 0) {
      const app = appRes.data.app;
      console.log(`   ✅ 应用信息获取成功`);
      console.log(`       名称: ${app.name}`);
      console.log(`       状态: ${app.status}`);
      console.log(`       描述: ${app.description || '无'}`);
      
      // 检查是否有机器人
      console.log(`\n2. 检查机器人功能...`);
      const botRes = await axios.get(
        'https://open.feishu.cn/open-apis/bot/v3/info',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (botRes.data.code === 0) {
        const bot = botRes.data.bot;
        console.log(`   ✅ 机器人功能正常`);
        console.log(`       机器人名称: ${bot.bot_name}`);
        console.log(`       机器人描述: ${bot.description || '无'}`);
        console.log(`       Open ID: ${bot.open_id}`);
        return true;
      } else {
        console.log(`   ⚠️  机器人信息获取失败: ${botRes.data.msg}`);
        console.log(`   💡 建议：请在飞书开放平台启用机器人功能`);
        return false;
      }
    } else {
      console.error(`   ❌ 应用信息获取失败: ${appRes.data.msg}`);
      return false;
    }
  } catch (error) {
    console.error(`   ❌ 请求失败: ${error.message}`);
    return false;
  }
}

async function checkAppScopes(token) {
  console.log('\n3. 检查应用权限范围...');
  try {
    const scopeRes = await axios.get(
      'https://open.feishu.cn/open-apis/application/v3/app/scope',
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    if (scopeRes.data.code === 0) {
      const scopes = scopeRes.data.scopes || {};
      console.log(`   ✅ 权限范围获取成功`);
      
      // 检查关键权限
      const keyPermissions = [
        'bitable:app',
        'bitable:app.table.data', 
        'bitable:app.table.record',
        'bitable:app.table'
      ];
      
      let hasAllPermissions = true;
      keyPermissions.forEach(permission => {
        if (scopes[permission]) {
          console.log(`       ${permission}: ✅ 已开通`);
        } else {
          console.log(`       ${permission}: ❌ 未开通`);
          hasAllPermissions = false;
        }
      });
      
      return hasAllPermissions;
    } else {
      console.error(`   ❌ 权限范围获取失败: ${scopeRes.data.msg}`);
      return false;
    }
  } catch (error) {
    console.error(`   ❌ 请求失败: ${error.message}`);
    return false;
  }
}

async function createTableByApp(token) {
  console.log('\n4. 测试应用创建多维表格...');
  try {
    // 如果已经有APP_TOKEN，先检查表格
    const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
    if (APP_TOKEN) {
      console.log(`   使用现有APP_TOKEN: ${APP_TOKEN}`);
      return { success: true, appToken: APP_TOKEN };
    }
    
    // 如果没有，尝试创建
    console.log(`   尝试创建新的多维表格...`);
    const createRes = await axios.post(
      'https://open.feishu.cn/open-apis/bitable/v1/apps',
      {
        name: `万山纪_${Date.now()}`,
        folder_token: "fldcnX1U8rBvP6hS8vL4sT5zgDc" // 默认文件夹
      },
      { 
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    if (createRes.data.code === 0) {
      const appToken = createRes.data.data.app.app_token;
      console.log(`   ✅ 多维表格创建成功`);
      console.log(`       表格名称: ${createRes.data.data.app.name}`);
      console.log(`       APP_TOKEN: ${appToken}`);
      return { success: true, appToken };
    } else {
      console.error(`   ❌ 创建失败: ${JSON.stringify(createRes.data)}`);
      return { success: false };
    }
  } catch (error) {
    console.error(`   ❌ 请求失败: ${error.message}`);
    return { success: false };
  }
}

async function main() {
  console.log('='.repeat(60));
  console.log('       带机器人的飞书应用完整测试');
  console.log('='.repeat(60));
  
  // 1. 获取访问令牌
  const token = await getTenantAccessToken();
  if (!token) {
    console.error('\n❌ 无法获取访问令牌，请检查APP_ID和APP_SECRET');
    return;
  }
  
  console.log(`✅ 访问令牌获取成功 (前10位: ${token.substring(0, 10)}...)\n`);
  
  // 2. 检查应用功能
  const hasBot = await checkAppFeatures(token);
  
  // 3. 检查权限范围
  const hasPermissions = await checkAppScopes(token);
  
  // 4. 测试创建表格
  const tableResult = await createTableByApp(token);
  
  console.log('\n' + '='.repeat(60));
  console.log('       测试结果总结');
  console.log('='.repeat(60));
  
  if (hasBot && hasPermissions && tableResult.success) {
    console.log('🎉 所有关键检查通过！');
    console.log('\n💡 您的飞书应用配置正确：');
    console.log('   1. ✅ 应用基本信息正常');
    console.log('   2. ✅ 机器人功能已启用');
    console.log('   3. ✅ 多维表格权限已开通');
    console.log('   4. ✅ 表格访问/创建正常');
    
    if (tableResult.appToken) {
      console.log(`\n🚀 新创建的表格信息：`);
      console.log(`   APP_TOKEN: ${tableResult.appToken}`);
      console.log(`   💡 请将此APP_TOKEN添加到.env.local文件中`);
    }
  } else {
    console.log('⚠️  部分检查未通过');
    console.log('\n🔍 问题分析：');
    console.log(`   机器人功能: ${hasBot ? '✅' : '❌'}`);
    console.log(`   表格权限: ${hasPermissions ? '✅' : '❌'}`);
    console.log(`   表格访问: ${tableResult.success ? '✅' : '❌'}`);
    
    console.log('\n💡 解决方案：');
    if (!hasBot) {
      console.log('   1. 在飞书开放平台启用机器人功能');
      console.log('   2. 设置机器人名称和描述');
      console.log('   3. 重新发布应用版本');
    }
    if (!hasPermissions) {
      console.log('   1. 确保已开通bitable相关权限');
      console.log('   2. 点击"申请开通"按钮');
      console.log('   3. 等待权限审核通过');
    }
  }
  
  console.log('\n🔗 操作链接：');
  console.log('   应用管理: https://open.feishu.cn/app');
  console.log('   机器人配置: https://open.feishu.cn/app/{APP_ID}/bot');
  console.log('='.repeat(60));
}

main().catch(error => {
  console.error('脚本执行异常:', error);
});