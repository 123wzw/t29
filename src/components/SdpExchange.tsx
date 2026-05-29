import { useState } from 'react';
import { Copy, Check, ArrowRight } from 'lucide-react';
import type { ConnectionState } from '@/types/webrtc';

interface SdpExchangeProps {
  localOffer: string;
  localAnswer: string;
  connectionState: ConnectionState;
  onCreateOffer: () => void;
  onAcceptOffer: (offer: string) => void;
  onAcceptAnswer: (answer: string) => void;
}

export function SdpExchange({
  localOffer,
  localAnswer,
  connectionState,
  onCreateOffer,
  onAcceptOffer,
  onAcceptAnswer,
}: SdpExchangeProps) {
  const [remoteOfferInput, setRemoteOfferInput] = useState('');
  const [remoteAnswerInput, setRemoteAnswerInput] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleAcceptOffer = () => {
    if (remoteOfferInput.trim()) {
      onAcceptOffer(remoteOfferInput.trim());
    }
  };

  const handleAcceptAnswer = () => {
    if (remoteAnswerInput.trim()) {
      onAcceptAnswer(remoteAnswerInput.trim());
    }
  };

  const canCreateOffer = ['idle', 'closed', 'failed', 'disconnected'].includes(connectionState);
  const showAnswerGenerated = ['waiting-answer', 'connected'].includes(connectionState);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">我是发起方</h3>
            <button
              onClick={onCreateOffer}
              disabled={!canCreateOffer}
              className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
            >
              创建连接
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              本地 Offer (复制发送给对方)
            </label>
            <div className="relative">
              <textarea
                value={localOffer}
                readOnly
                placeholder="点击「创建连接」生成本地 Offer..."
                className="w-full h-32 p-3 pr-10 text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {localOffer && (
                <button
                  onClick={() => copyToClipboard(localOffer, 'offer')}
                  className="absolute top-2 right-2 p-1.5 text-gray-500 hover:text-gray-700 transition-colors"
                  title="复制"
                >
                  {copiedField === 'offer' ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              对方 Answer
            </label>
            <textarea
              value={remoteAnswerInput}
              onChange={(e) => setRemoteAnswerInput(e.target.value)}
              placeholder="粘贴对方的 Answer..."
              className="w-full h-32 p-3 text-xs font-mono border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleAcceptAnswer}
              disabled={!remoteAnswerInput.trim() || connectionState !== 'offer-created'}
              className="w-full px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
            >
              确认连接
            </button>
          </div>
        </div>

        <div className="hidden lg:flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
            <ArrowRight className="w-6 h-6 text-gray-400" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">我是接收方</h3>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              对方 Offer
            </label>
            <textarea
              value={remoteOfferInput}
              onChange={(e) => setRemoteOfferInput(e.target.value)}
              placeholder="粘贴对方的 Offer..."
              className="w-full h-32 p-3 text-xs font-mono border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleAcceptOffer}
              disabled={!remoteOfferInput.trim() || !canCreateOffer}
              className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
            >
              生成应答
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              本地 Answer (复制发送给对方)
            </label>
            <div className="relative">
              <textarea
                value={localAnswer}
                readOnly
                placeholder="应答会在此生成..."
                className="w-full h-32 p-3 pr-10 text-xs font-mono bg-gray-50 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              {localAnswer && (
                <button
                  onClick={() => copyToClipboard(localAnswer, 'answer')}
                  className="absolute top-2 right-2 p-1.5 text-gray-500 hover:text-gray-700 transition-colors"
                  title="复制"
                >
                  {copiedField === 'answer' ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAnswerGenerated && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-sm text-amber-800">
            <span className="font-medium">提示：</span>
            {connectionState === 'waiting-answer'
              ? '请复制本地 Answer 并发送给对方，对方确认后即可建立连接。'
              : '连接已建立！可以开始语音通话。'}
          </p>
        </div>
      )}
    </div>
  );
}
