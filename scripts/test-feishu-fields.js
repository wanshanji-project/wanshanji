// 修改测试用例，去掉status字段（因为表格中还没有）
const testCases = [
  // 使用表格中已有的字段
  {
    name: '使用已有字段',
    fields: {
      'policy_id': `TEST_${Date.now()}`,
      'title': 'API写入测试标题',
      'plain_language_summary': '这是通过API写入的测试记录'
    }
  },
  // 最简单的测试
  {
    name: '最简单测试',
    fields: {
      'policy_id': `TEST_SIMPLE_${Date.now()}`
    }
  }
];