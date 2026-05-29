import { Mic, Square, Pause, Play, Download, Trash2, StopCircle } from 'lucide-react';
import type { Recording, UseRecordingResult } from '@/hooks/useRecording';
import { formatDuration } from '@/utils/audio';

interface RecordingPanelProps {
  isConnected: boolean;
  recording: UseRecordingResult;
  onStartRecording: () => void;
}

function RecordingItem({
  recording,
  isPlaying,
  onPlay,
  onStop,
  onDownload,
  onDelete,
}: {
  recording: Recording;
  isPlaying: boolean;
  onPlay: () => void;
  onStop: () => void;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const dateStr = recording.createdAt.toLocaleString('zh-CN');

  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={isPlaying ? onStop : onPlay}
          className="flex-shrink-0 w-10 h-10 rounded-full bg-teal-500 hover:bg-teal-600 text-white flex items-center justify-center transition-colors"
        >
          {isPlaying ? <StopCircle className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-800 truncate">{recording.name}</p>
          <p className="text-xs text-gray-500">{dateStr} · {formatDuration(recording.duration)}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={onDownload}
          className="p-2 text-gray-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
          title="下载WAV"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title="删除"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function RecordingPanel({ isConnected, recording, onStartRecording }: RecordingPanelProps) {
  const {
    isRecording,
    isPaused,
    recordingDuration,
    recordings,
    isPlaying,
    currentPlayingId,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    playRecording,
    stopPlaying,
    deleteRecording,
    downloadRecording,
  } = recording;

  const handleStart = async () => {
    try {
      await onStartRecording();
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('开始录音失败，请确保已授予麦克风权限');
    }
  };

  const handleStop = async () => {
    await stopRecording();
  };

  const canRecord = isConnected && !isRecording;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">📼 通话录音</h3>
        {isRecording && (
          <div className="flex items-center gap-2 text-red-600">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium">
              录制中 {formatDuration(recordingDuration)}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {!isRecording ? (
          <button
            onClick={handleStart}
            disabled={!canRecord}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
          >
            <Mic className="w-4 h-4" />
            开始录制
          </button>
        ) : (
          <>
            {isPaused ? (
              <button
                onClick={resumeRecording}
                className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-medium"
              >
                <Play className="w-4 h-4" />
                继续
              </button>
            ) : (
              <button
                onClick={pauseRecording}
                className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors text-sm font-medium"
              >
                <Pause className="w-4 h-4" />
                暂停
              </button>
            )}
            <button
              onClick={handleStop}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
            >
              <Square className="w-4 h-4" />
              结束录制
            </button>
          </>
        )}
      </div>

      {!isConnected && !isRecording && (
        <p className="text-sm text-gray-500">请先建立连接后再录制通话</p>
      )}

      <div className="space-y-2">
        {recordings.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">暂无录音记录</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recordings.map((rec) => (
              <RecordingItem
                key={rec.id}
                recording={rec}
                isPlaying={isPlaying && currentPlayingId === rec.id}
                onPlay={() => playRecording(rec.id)}
                onStop={() => stopPlaying()}
                onDownload={() => downloadRecording(rec.id)}
                onDelete={() => deleteRecording(rec.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
