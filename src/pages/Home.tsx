import { useWebRTC } from '@/hooks/useWebRTC';
import { useTTS } from '@/hooks/useTTS';
import { useRecording } from '@/hooks/useRecording';
import { StatusIndicator } from '@/components/StatusIndicator';
import { SdpExchange } from '@/components/SdpExchange';
import { CallControls } from '@/components/CallControls';
import { TtsInput } from '@/components/TtsInput';
import { RecordingPanel } from '@/components/RecordingPanel';
import { PhoneCall, Info } from 'lucide-react';

export default function Home() {
  const {
    connectionState,
    localOffer,
    localAnswer,
    isMuted,
    callDuration,
    createOffer,
    acceptOffer,
    acceptAnswer,
    toggleMute,
    closeConnection,
    injectTtsAudio,
    getRecordableStreams,
  } = useWebRTC();

  const {
    isSpeaking,
    isLoading,
    speakLocal,
    synthesizeToBuffer,
  } = useTTS();

  const recording = useRecording();

  const handleSendTts = async (text: string) => {
    const buffer = await synthesizeToBuffer(text);
    if (buffer) {
      injectTtsAudio(buffer);
    }
  };

  const handleStartRecording = async () => {
    const streams = getRecordableStreams();
    if (streams.length === 0) {
      throw new Error('没有可用的音频流用于录制');
    }
    await recording.startRecording(streams);
  };

  const isConnected = connectionState === 'connected';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center">
                <PhoneCall className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">WebRTC 语音通话</h1>
                <p className="text-sm text-gray-500">P2P 实时语音 + TTS + 录音</p>
              </div>
            </div>
            <StatusIndicator state={connectionState} callDuration={callDuration} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-8">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">使用说明</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>发起方点击「创建连接」，生成 Offer 并发送给对方</li>
                <li>接收方粘贴 Offer，点击「生成应答」，生成 Answer 并发回</li>
                <li>发起方粘贴 Answer 并确认，即可建立连接</li>
                <li>连接建立后可使用通话录音功能录制双方对话</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-6">🔗 建立连接</h2>
          <SdpExchange
            localOffer={localOffer}
            localAnswer={localAnswer}
            connectionState={connectionState}
            onCreateOffer={createOffer}
            onAcceptOffer={acceptOffer}
            onAcceptAnswer={acceptAnswer}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-6">🎙️ 通话控制</h2>
            <CallControls
              isMuted={isMuted}
              isConnected={isConnected}
              onToggleMute={toggleMute}
              onEndCall={closeConnection}
            />
            <div className="mt-6 text-center text-sm text-gray-500">
              {isConnected ? (
                <p>语音通话已建立，可使用麦克风或 TTS 发送语音</p>
              ) : (
                <p>建立连接后可使用语音通话功能</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <TtsInput
              isConnected={isConnected}
              isSpeaking={isSpeaking}
              isLoading={isLoading}
              onSend={handleSendTts}
              onSpeakLocal={speakLocal}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <RecordingPanel
            isConnected={isConnected}
            recording={recording}
            onStartRecording={handleStartRecording}
          />
        </div>

        <footer className="mt-12 text-center text-sm text-gray-400">
          <p>纯前端 WebRTC 应用 · 无需服务器 · 本地 TTS 合成 · 通话录音</p>
        </footer>
      </main>
    </div>
  );
}
