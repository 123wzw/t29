import type { ConnectionState } from '@/types/webrtc';

interface StatusIndicatorProps {
  state: ConnectionState;
  callDuration: number;
}

const stateConfig: Record<ConnectionState, { color: string; label: string }> = {
  idle: { color: 'bg-gray-400', label: '未连接' },
  'creating-offer': { color: 'bg-yellow-400 animate-pulse', label: '创建连接中...' },
  'offer-created': { color: 'bg-blue-400', label: '等待应答' },
  'waiting-answer': { color: 'bg-blue-400', label: '等待确认' },
  connecting: { color: 'bg-yellow-400 animate-pulse', label: '连接中...' },
  connected: { color: 'bg-green-500', label: '已连接' },
  disconnected: { color: 'bg-orange-500', label: '连接断开' },
  failed: { color: 'bg-red-500', label: '连接失败' },
  closed: { color: 'bg-gray-500', label: '已关闭' },
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function StatusIndicator({ state, callDuration }: StatusIndicatorProps) {
  const config = stateConfig[state];

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <span className={`w-3 h-3 rounded-full ${config.color}`} />
        <span className="text-sm font-medium text-gray-700">{config.label}</span>
      </div>
      {state === 'connected' && (
        <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
          <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm font-mono text-gray-700">{formatDuration(callDuration)}</span>
        </div>
      )}
    </div>
  );
}
