// E:\万山纪项目\03-代码\scripts\deep-diagnose-feishu.js
const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

console.log('🔍 飞书应用深度诊断\n');

const APP_ID = process.env.FEISHU_APP_ID;
const APP_SECRET = process.env.FEISHU_APP_SECRET;
const APP_TOKEN = process.env.FEISHU_APP_TOKEN;
const TABLE_ID = process.env.POLICY_TABLE_ID;

console.log('📋 当前配置：');
console.log(`- APP_ID: ${APP_ID} (${APP_ID === 'cli_a90e3bda47b8dcd3' ? '✅ 这是新应用' : '⚠️ 检查是否为最新应用'})`);
console.log(`- APP_TOKEN: ${APP_TOKEN}`);
console.log(`- TABLE_ID: ${TABLE_ID}`);
console.log('');

async function getTenantAccessToken() {
    try {
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
            { app_id: APP_ID, app_secret: APP_SECRET }
        );
        return response.data.code === 0 ? response.data.tenant_access_token : null;
    } catch (error) {
        console.error('获取令牌失败:', error.message);
        return null;
    }
}

async function main() {
    const token = await getTenantAccessToken();
    if (!token) {
        console.error('❌ 无法获取访问令牌，请检查APP_ID和APP_SECRET');
        return;
    }
    
    console.log(`✅ 访问令牌获取成功 (前10位: ${token.substring(0, 10)}...)\n`);
    
    console.log('1. 检查应用基本信息...');
    try {
        const appRes = await axios.get('https://open.feishu.cn/open-apis/application/v3/app/get', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        if (appRes.data.code === 0) {
            const app = appRes.data.app;
            console.log(`   ✅ 应用信息：`);
            console.log(`      名称: ${app.name}`);
            console.log(`      状态: ${app.status}`);
            console.log(`      描述: ${app.description || '无'}`);
            console.log(`      创建时间: ${app.create_time || '未知'}`);
        } else {
            console.error(`   ❌ 应用信息获取失败: ${JSON.stringify(appRes.data)}`);
        }
    } catch (error) {
        console.error(`   ❌ 应用信息请求失败: ${error.message}`);
    }
    
    console.log('\n2. 检查应用权限列表...');
    try {
        const scopeRes = await axios.get('https://open.feishu.cn/open-apis/application/v3/app/scope', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        if (scopeRes.data.code === 0) {
            console.log(`   ✅ 权限列表获取成功`);
            const scopes = scopeRes.data.scopes || {};
            
            if (scopes.bitable_app) {
                console.log(`      bitable_app: ✅ 已开通`);
            } else {
                console.log(`      bitable_app: ❌ 未开通`);
            }
            
            if (scopes.bitable_app_table_data) {
                console.log(`      bitable_app_table_data: ✅ 已开通`);
            } else {
                console.log(`      bitable_app_table_data: ❌ 未开通`);
            }
            
            if (scopes.bitable_app_table_record) {
                console.log(`      bitable_app_table_record: ✅ 已开通`);
            } else {
                console.log(`      bitable_app_table_record: ❌ 未开通`);
            }
            
            console.log(`\n      全部权限列表:`);
            Object.keys(scopes).forEach(key => {
                if (key.includes('bitable')) {
                    console.log(`      - ${key}: ${scopes[key] ? '✅' : '❌'}`);
                }
            });
        } else {
            console.error(`   ❌ 权限列表获取失败: ${JSON.stringify(scopeRes.data)}`);
        }
    } catch (error) {
        console.error(`   ❌ 权限列表请求失败: ${error.message}`);
    }
    
    console.log('\n3. 检查应用版本状态...');
    try {
        const versionRes = await axios.get('https://open.feishu.cn/open-apis/application/v3/app/version', {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        if (versionRes.data.code === 0) {
            const versions = versionRes.data.versions || [];
            console.log(`   ✅ 发现 ${versions.length} 个版本`);
            
            versions.forEach((version, index) => {
                console.log(`     版本${index + 1}: ${version.version} - ${version.status}`);
                console.log(`         描述: ${version.description || '无'}`);
                console.log(`         创建时间: ${version.create_time || '未知'}`);
            });
            
            const publishedVersion = versions.find(v => v.status === '已发布');
            if (publishedVersion) {
                console.log(`   ✅ 有已发布的版本: ${publishedVersion.version}`);
            } else {
                console.log(`   ❌ 没有已发布的版本！`);
                console.log(`     请前往飞书开放平台发布应用版本。`);
            }
        } else {
            console.error(`   ❌ 版本信息获取失败: ${JSON.stringify(versionRes.data)}`);
        }
    } catch (error) {
        console.error(`   ❌ 版本信息请求失败: ${error.message}`);
    }
    
    console.log('\n4. 检查表格访问...');
    try {
        const tableRes = await axios.get(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (tableRes.data.code === 0) {
            const table = tableRes.data.data.table;
            console.log(`   ✅ 表格访问正常`);
            console.log(`      表格名称: ${table.name}`);
            console.log(`      字段数量: ${table.fields ? table.fields.length : 0}`);
            
            if (table.fields && table.fields.length > 0) {
                console.log(`      字段列表:`);
                table.fields.slice(0, 10).forEach(field => {
                    console.log(`      - ${field.field_name} (${field.type})`);
                });
                if (table.fields.length > 10) {
                    console.log(`      ... 还有 ${table.fields.length - 10} 个字段`);
                }
            }
        } else {
            console.error(`   ❌ 表格访问失败: ${JSON.stringify(tableRes.data)}`);
        }
    } catch (error) {
        console.error(`   ❌ 表格访问请求失败: ${error.message}`);
    }
    
    console.log('\n5. 测试简单写入...');
    try {
        const testRecord = {
            fields: {
                "policy_id": `DIAG_${Date.now()}`,
                "title": "诊断测试",
                "status": "草稿"
            }
        };
        
        const writeRes = await axios.post(
            `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
            testRecord,
            { 
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        if (writeRes.data.code === 0) {
            console.log(`   ✅ 写入成功！`);
            console.log(`      记录ID: ${writeRes.data.data.record.record_id}`);
            
            // 清理测试记录
            await axios.delete(
                `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${writeRes.data.data.record.record_id}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log(`   ✅ 测试记录已清理`);
        } else {
            console.error(`   ❌ 写入失败: ${JSON.stringify(writeRes.data)}`);
            
            if (writeRes.data.code === 91403) {
                console.log(`\n🔍 91403错误详细分析：`);
                console.log(`   可能原因：`);
                console.log(`   1. 应用权限未开通（bitable:app.table.data 等）`);
                console.log(`   2. 应用未发布版本`);
                console.log(`   3. 表格字段不存在或名称错误`);
                console.log(`   4. 应用没有该表格的访问权限`);
                console.log(`\n💡 解决方案：`);
                console.log(`   1. 访问飞书开放平台: https://open.feishu.cn/app`);
                console.log(`   2. 找到应用ID: ${APP_ID}`);
                console.log(`   3. 进入"权限管理"，确保以下权限已开通：`);
                console.log(`      - bitable:app`);
                console.log(`      - bitable:app.table.data`);
                console.log(`      - bitable:app.table.record`);
                console.log(`   4. 进入"版本管理与发布"，发布应用版本`);
                console.log(`   5. 确保表格是由该应用创建的`);
            }
        }
    } catch (error) {
        console.error(`   ❌ 写入请求失败: ${error.message}`);
        if (error.response) {
            console.error(`      状态码: ${error.response.status}`);
            console.error(`      返回: ${JSON.stringify(error.response.data)}`);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('诊断完成');
    console.log('='.repeat(60));
}

main();