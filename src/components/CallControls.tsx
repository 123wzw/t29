import { Mic, MicOff, PhoneOff } from 'lucide-react';

interface CallControlsProps {
  isMuted: boolean;
  isConnected: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
}

export function CallControls({ isMuted, isConnected, onToggleMute, onEndCall }: CallControlsProps) {
  return (
    <div className="flex items-center justify-center gap-6">
      <button
        onClick={onToggleMute}
        disabled={!isConnected}
        className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-200 ${
          isConnected
            ? isMuted
              ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200'
              : 'bg-teal-500 hover:bg-teal-600 shadow-lg shadow-teal-200'
            : 'bg-gray-200 cursor-not-allowed'
        }`}
      >
        {isMuted ? (
          <MicOff className="w-7 h-7 text-white" />
        ) : (
          <Mic className="w-7 h-7 text-white" />
        )}
        {isConnected && !isMuted && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-pulse" />
        )}
      </button>

      <button
        onClick={onEndCall}
        disabled={!isConnected}
        className={`flex items-center justify-center w-16 h-16 rounded-full transition-all duration-200 ${
          isConnected
            ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200 rotate-[135deg]'
            : 'bg-gray-200 cursor-not-allowed rotate-[135deg]'
        }`}
      >
        <PhoneOff className="w-7 h-7 text-white" />
      </button>
    </div>
  );
}
