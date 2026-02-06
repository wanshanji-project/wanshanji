// E:\万山纪项目\03-代码\scripts\test-new-app-permissions.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🔍 测试新应用权限...\n');

// 从环境变量读取
const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('📋 配置信息：');
console.log(`- APP_ID: ${APP_ID}`);
console.log(`- APP_TOKEN: ${APP_TOKEN}`);
console.log(`- TABLE_ID: ${TABLE_ID}`);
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
        if (response.data.code === 0) {
            return response.data.tenant_access_token;
        } else {
            console.error('获取tenant_access_token失败：', response.data);
            return null;
        }
    } catch (error) {
        console.error('请求tenant_access_token失败：', error.message);
        return null;
    }
}

async function testReadPermission(accessToken) {
    console.log('1. 测试读取权限...');
    try {
        const response = await axios.get(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                params: {
                    page_size: 1
                }
            }
        );
        if (response.data.code === 0) {
            console.log('   ✅ 读取权限正常');
            return true;
        } else {
            console.error('   ❌ 读取权限失败：', response.data);
            return false;
        }
    } catch (error) {
        console.error('   ❌ 读取请求失败：', error.message);
        return false;
    }
}

async function testWritePermission(accessToken) {
    console.log('2. 测试写入权限...');
    const testRecord = {
        fields: {
            "policy_id": `TEST_WRITE_${Date.now()}`,
            "title": "写入权限测试",
            "issuing_body": "测试脚本",
            "status": "草稿",
            "source_type": "测试"
        }
    };
    try {
        const response = await axios.post(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
            testRecord,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        if (response.data.code === 0) {
            console.log('   ✅ 写入权限正常');
            console.log(`   记录ID：${response.data.data.record.record_id}`);
            return response.data.data.record.record_id;
        } else {
            console.error('   ❌ 写入权限失败：', response.data);
            return null;
        }
    } catch (error) {
        console.error('   ❌ 写入请求失败：', error.message);
        return null;
    }
}

async function testDeletePermission(accessToken, recordId) {
    console.log('3. 测试删除权限...');
    try {
        const response = await axios.delete(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        if (response.data.code === 0) {
            console.log('   ✅ 删除权限正常');
            return true;
        } else {
            console.error('   ❌ 删除权限失败：', response.data);
            return false;
        }
    } catch (error) {
        console.error('   ❌ 删除请求失败：', error.message);
        return false;
    }
}

async function main() {
    // 获取访问令牌
    const accessToken = await getTenantAccessToken();
    if (!accessToken) {
        console.error('❌ 无法获取访问令牌，请检查APP_ID和APP_SECRET');
        return;
    }
    console.log(`✅ 访问令牌获取成功\n`);

    // 测试读取
    const canRead = await testReadPermission(accessToken);
    if (!canRead) {
        console.log('❌ 读取权限测试失败，终止测试');
        return;
    }

    // 测试写入
    const recordId = await testWritePermission(accessToken);
    if (!recordId) {
        console.log('❌ 写入权限测试失败，终止测试');
        return;
    }

    // 测试删除
    await testDeletePermission(accessToken, recordId);

    console.log('\n✅ 新应用权限测试完成。');
}

main();