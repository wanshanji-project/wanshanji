// E:\万山纪项目\03-代码\scripts\comprehensive-permission-check.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🔍 综合权限诊断开始...\n');

// 读取环境变量
const FEISHU_APP_ID = process.env.FEISHU_APP_ID;
const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET;
const FEISHU_APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const POLICY_TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('📋 当前配置：');
console.log(`- APP_ID: ${FEISHU_APP_ID}`);
console.log(`- APP_TOKEN: ${FEISHU_APP_TOKEN}`);
console.log(`- TABLE_ID: ${POLICY_TABLE_ID}`);
console.log('');

let tenantAccessToken = '';

async function getTenantAccessToken() {
    console.log('1. 获取飞书租户访问令牌...');
    try {
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
            {
                app_id: FEISHU_APP_ID,
                app_secret: FEISHU_APP_SECRET,
            },
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 10000
            }
        );
        
        if (response.data.code === 0) {
            tenantAccessToken = response.data.tenant_access_token;
            console.log(`   ✅ 令牌获取成功 (前10位: ${tenantAccessToken.substring(0, 10)}...)`);
            return true;
        } else {
            console.error(`   ❌ 令牌获取失败: ${JSON.stringify(response.data)}`);
            return false;
        }
    } catch (error) {
        console.error(`   ❌ 令牌请求失败: ${error.message}`);
        return false;
    }
}

async function getAppInfo() {
    console.log('\n2. 获取应用基本信息...');
    try {
        const response = await axios.get(
            'https://open.feishu.cn/open-apis/application/v3/app/get',
            {
                headers: {
                    'Authorization': `Bearer ${tenantAccessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (response.data.code === 0) {
            const app = response.data.app;
            console.log(`   ✅ 应用信息获取成功`);
            console.log(`   应用名称: ${app.name}`);
            console.log(`   应用描述: ${app.description}`);
            console.log(`   应用状态: ${app.status}`);
            return true;
        } else {
            console.error(`   ❌ 应用信息获取失败: ${JSON.stringify(response.data)}`);
            return false;
        }
    } catch (error) {
        console.error(`   ❌ 应用信息请求失败: ${error.message}`);
        return false;
    }
}

async function checkTableAccess() {
    console.log('\n3. 检查表格访问权限...');
    
    // 尝试读取表格信息
    console.log('   a) 尝试读取表格信息...');
    try {
        const readResponse = await axios.get(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}`,
            {
                headers: {
                    'Authorization': `Bearer ${tenantAccessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (readResponse.data.code === 0) {
            console.log(`      ✅ 表格读取成功`);
            console.log(`      表格名称: ${readResponse.data.data.table.name}`);
        } else {
            console.error(`      ❌ 表格读取失败: ${JSON.stringify(readResponse.data)}`);
        }
    } catch (error) {
        console.error(`      ❌ 表格读取请求失败: ${error.message}`);
    }
    
    // 尝试写入测试记录
    console.log('\n   b) 尝试写入测试记录...');
    try {
        const testRecord = {
            fields: {
                "policy_id": `TEST_${Date.now()}`,
                "title": "权限测试记录",
                "issuing_body": "诊断脚本",
                "status": "草稿",
                "source_type": "测试"
            }
        };
        
        const writeResponse = await axios.post(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/records`,
            testRecord,
            {
                headers: {
                    'Authorization': `Bearer ${tenantAccessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (writeResponse.data.code === 0) {
            console.log(`      ✅ 表格写入成功`);
            console.log(`      记录ID: ${writeResponse.data.data.record.record_id}`);
            
            // 尝试删除测试记录（清理）
            console.log('\n   c) 清理测试记录...');
            try {
                await axios.delete(
                    `https://open.feishu.cn/open-apis/bitable/v1/apps/${FEISHU_APP_TOKEN}/tables/${POLICY_TABLE_ID}/records/${writeResponse.data.data.record.record_id}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${tenantAccessToken}`,
                            'Content-Type': 'application/json'
                        }
                    }
                );
                console.log(`      ✅ 测试记录清理成功`);
            } catch (cleanupError) {
                console.error(`      ⚠️  清理失败（可忽略）: ${cleanupError.message}`);
            }
        } else {
            console.error(`      ❌ 表格写入失败: ${JSON.stringify(writeResponse.data)}`);
            
            // 如果是91403错误，提供解决方案
            if (writeResponse.data.code === 91403) {
                console.log('\n   🚨 91403 Forbidden 错误解决方案：');
                console.log('      1. 前往飞书开放平台：https://open.feishu.cn/app');
                console.log(`      2. 找到应用 "${FEISHU_APP_ID}"`);
                console.log('      3. 进入"权限管理"页面');
                console.log('      4. 确保以下权限已开通：');
                console.log('         - bitable:app');
                console.log('         - bitable:app.table.data');
                console.log('         - bitable:app.table.record');
                console.log('      5. 发布新版本并等待审核通过（如有）');
                console.log('\n      或者，我们可以创建全新的应用：');
                console.log('      运行: node scripts/create-new-app-with-permissions.js');
            }
        }
    } catch (error) {
        console.error(`      ❌ 表格写入请求失败: ${error.message}`);
    }
}

async function main() {
    console.log('========================================');
    console.log('       飞书权限综合诊断');
    console.log('========================================\n');
    
    // 步骤1：获取访问令牌
    const tokenSuccess = await getTenantAccessToken();
    if (!tokenSuccess) {
        console.log('\n❌ 无法获取访问令牌，诊断终止。');
        return;
    }
    
    // 步骤2：检查应用信息
    await getAppInfo();
    
    // 步骤3：检查表格访问权限
    await checkTableAccess();
    
    console.log('\n========================================');
    console.log('       诊断完成');
    console.log('========================================');
}

main().catch(error => {
    console.error('❌ 诊断脚本执行失败:', error);
});