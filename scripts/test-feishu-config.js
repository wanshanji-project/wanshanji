// 测试写入表格记录 - 简化版本
async function testFeishuWrite(accessToken) {
  try {
    console.log('\n3. 测试写入表格记录（简化版）...');
    
    if (!config.POLICY_TABLE_ID) {
      console.error('缺少 POLICY_TABLE_ID，跳过写入测试');
      return false;
    }
    
    // 更简单的测试记录，只包含必填字段
    const testRecord = {
      fields: {
        'policy_id': `TEST_${Date.now()}`,
        'title': 'API写入测试',
        'status': '草稿'
      }
    };
    
    console.log('测试数据:', JSON.stringify(testRecord, null, 2));
    
    const response = await fetch(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${config.FEISHU_APP_TOKEN}/tables/${config.POLICY_TABLE_ID}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(testRecord)
      }
    );

    const data = await response.json();
    console.log('响应:', JSON.stringify(data, null, 2));

    if (data.code === 0) {
      console.log('✅ 表格写入成功');
      console.log('记录ID:', data.data?.records?.[0]?.record_id);
      return true;
    } else {
      console.error('❌ 表格写入失败:', data.msg);
      console.error('错误码:', data.code);
      
      if (data.code === 1254047) {
        console.error('可能原因: 表格ID不存在或字段名错误');
      } else if (data.code === 1254048) {
        console.error('可能原因: 字段类型不匹配');
      } else if (data.code === 91403) {
        console.error('可能原因: 权限不足，需要 bitable:app 读写权限');
        console.error('当前可能只有 bitable:app:readonly 只读权限');
      }
      
      return false;
    }
  } catch (error) {
    console.error('网络错误:', error.message);
    return false;
  }
}