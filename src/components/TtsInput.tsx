import { useState } from 'react';
import { Send, Volume2, VolumeX, Loader2 } from 'lucide-react';

interface TtsInputProps {
  isConnected: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  onSend: (text: string) => void;
  onSpeakLocal: (text: string) => void;
}

export function TtsInput({ isConnected, isSpeaking, isLoading, onSend, onSpeakLocal }: TtsInputProps) {
  const [text, setText] = useState('');

  const handleSend = () => {
    if (text.trim()) {
      onSend(text.trim());
      setText('');
    }
  };

  const handleSpeakLocal = () => {
    if (text.trim()) {
      onSpeakLocal(text.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">文本转语音 (TTS)</h3>
        <div className="flex items-center gap-2">
          {isSpeaking && (
            <span className="flex items-center gap-1 text-sm text-teal-600">
              <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
              播放中...
            </span>
          )}
        </div>
      </div>

      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入要转换的文本..."
          disabled={!isConnected}
          className="w-full h-24 p-4 pr-24 text-sm border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
        />
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            onClick={handleSpeakLocal}
            disabled={!text.trim() || isSpeaking || isLoading}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
            title="本地预览"
          >
            {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={handleSend}
            disabled={!text.trim() || !isConnected || isLoading}
            className="p-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            title="发送语音"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['你好！', '很高兴认识你', '听得见吗？', '再见'].map((phrase) => (
          <button
            key={phrase}
            onClick={() => setText(phrase)}
            disabled={!isConnected}
            className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {phrase}
          </button>
        ))}
      </div>

      <p className="text-xs text-gray-500">
        💡 提示：输入文本后点击发送按钮，TTS合成的语音将通过WebRTC发送给对方
      </p>
    </div>
  );
}
