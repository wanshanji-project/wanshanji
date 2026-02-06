"use client";

import Header from "@/components/Header";
import VoiceRecorderPanel from "@/components/VoiceRecorderPanel";
import KnowledgeDraftBox from "@/components/KnowledgeDraftBox";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-4 md:p-8">    
      <Header />

      <main className="max-w-6xl mx-auto mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">    
              <h2 className="text-2xl font-bold text-gray-800 mb-2">灵感速记 · 语音录入</h2>
              <p className="text-gray-600 mb-6">对着麦克风说出您的财税法灵感或见闻</p>     

              <VoiceRecorderPanel />
            </div>
          </div>

          <div className="lg:col-span-1">
            <KnowledgeDraftBox />
          </div>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto mt-12 pt-8 border-t border-gray-300 text-center text-gray-500 text-sm">
        <p>万山纪财税法合规智能系统 - MVP-1 合规内容工作室 | 开发测试版</p>
      </footer>
    </div>
  );
}
