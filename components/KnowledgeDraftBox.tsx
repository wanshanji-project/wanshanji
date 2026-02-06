// E:\万山纪项目\03-代码\components\KnowledgeDraftBox.tsx
'use client';

import React from 'react';

const KnowledgeDraftBox: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200 h-full">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">知识草稿箱</h2>
          <p className="text-gray-600 text-sm">待处理的灵感与见闻</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-blue-600">1</div>
          <div className="text-xs text-gray-500">待处理项</div>
        </div>
      </div>

      <div className="text-center py-8">
        <div className="text-gray-400 text-4xl mb-2">📝</div>
        <p className="text-gray-500">草稿箱空空如也</p>
        <p className="text-sm text-gray-400 mt-1">尝试录制一些语音灵感吧！</p>
      </div>
    </div>
  );
};

export default KnowledgeDraftBox;