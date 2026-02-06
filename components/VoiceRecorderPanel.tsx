'use client';

import { useState } from 'react';

interface AIAnalysisResult {
  summary: string;
  tags: string[];
  type: string;
}

export default function VoiceRecorderPanel() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);

  const startRecording = async () => {
    console.log('开始录音');
    setIsRecording(true);
    setRecordingTime(0);
  };

  const stopRecording = () => {
    console.log('停止录音');
    setIsRecording(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div>
      <h2>语音录入与自动消化</h2>
      <div>
        {!isRecording ? (
          <button onClick={startRecording} disabled={isProcessing}>
            开始录音
          </button>
        ) : (
          <button onClick={stopRecording}>
            停止录音
          </button>
        )}
      </div>
      {isRecording && (
        <div>录音中... {formatTime(recordingTime)}</div>
      )}
      {transcript && (
        <div>
          <h3>转写文本</h3>
          <p>{transcript}</p>
        </div>
      )}
      {analysis && (
        <div>
          <h3>AI分析结果</h3>
          <p>摘要: {analysis.summary}</p>
          <p>标签: {analysis.tags.join(', ')}</p>
          <p>类型: {analysis.type}</p>
        </div>
      )}
    </div>
  );
}
