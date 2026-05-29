import { useState, useRef, useCallback, useEffect } from 'react';
import { audioBufferToWav, downloadBlob, formatDuration, blobToAudioBuffer } from '@/utils/audio';

export interface Recording {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  duration: number;
  createdAt: Date;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  recordingDuration: number;
  recordings: Recording[];
  isPlaying: boolean;
  currentPlayingId: string | null;
}

export interface RecordingActions {
  startRecording: (streams: MediaStream[]) => Promise<void>;
  stopRecording: () => Promise<Recording | null>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  playRecording: (id: string) => void;
  stopPlaying: () => void;
  deleteRecording: (id: string) => void;
  downloadRecording: (id: string) => void;
}

export type UseRecordingResult = RecordingState & RecordingActions;

export function useRecording(): UseRecordingResult {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mergerRef = useRef<ChannelMergerNode | null>(null);
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const sourceNodesRef = useRef<Map<string, MediaStreamAudioSourceNode>>(new Map());
  const recordedChunksRef = useRef<Blob[]>([]);
  const durationTimerRef = useRef<number | null>(null);
  const playAudioRef = useRef<HTMLAudioElement | null>(null);
  const playSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const cleanupRecording = useCallback(() => {
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }

    if (mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch (e) {}
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current = null;
    }

    sourceNodesRef.current.forEach(source => {
      try {
        source.disconnect();
      } catch (e) {}
    });
    sourceNodesRef.current.clear();

    if (mergerRef.current) {
      try {
        mergerRef.current.disconnect();
      } catch (e) {}
      mergerRef.current = null;
    }

    if (destinationRef.current) {
      try {
        destinationRef.current.disconnect();
      } catch (e) {}
      destinationRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }

    recordedChunksRef.current = [];
    setRecordingDuration(0);
  }, []);

  const stopPlayingInternal = useCallback(() => {
    if (playAudioRef.current) {
      playAudioRef.current.pause();
      playAudioRef.current.srcObject = null;
      playAudioRef.current = null;
    }
    if (playSourceRef.current) {
      try {
        playSourceRef.current.stop();
      } catch (e) {}
      playSourceRef.current = null;
    }
    setIsPlaying(false);
    setCurrentPlayingId(null);
  }, []);

  const startRecording = useCallback(async (streams: MediaStream[]) => {
    try {
      cleanupRecording();

      if (streams.length === 0) {
        throw new Error('No audio streams provided for recording');
      }

      audioContextRef.current = new AudioContext();
      const ac = audioContextRef.current;

      const audioStreams = streams.filter(s => s.getAudioTracks().length > 0);
      mergerRef.current = ac.createChannelMerger(audioStreams.length);
      destinationRef.current = ac.createMediaStreamDestination();

      audioStreams.forEach((stream, index) => {
        const source = ac.createMediaStreamSource(stream);
        source.connect(mergerRef.current!, 0, index);
        sourceNodesRef.current.set(stream.id, source);
      });

      mergerRef.current.connect(destinationRef.current);

      const combinedStream = destinationRef.current.stream;

      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
      ];
      let selectedMimeType = '';
      for (const type of mimeTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
          selectedMimeType = type;
          break;
        }
      }

      const options: MediaRecorderOptions = selectedMimeType
        ? { mimeType: selectedMimeType }
        : {};

      mediaRecorderRef.current = new MediaRecorder(combinedStream, options);
      recordedChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.start(100);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingDuration(0);

      durationTimerRef.current = window.setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Error starting recording:', error);
      cleanupRecording();
      throw error;
    }
  }, [cleanupRecording]);

  const stopRecording = useCallback(async (): Promise<Recording | null> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
        cleanupRecording();
        resolve(null);
        return;
      }

      const duration = recordingDuration;

      mediaRecorderRef.current.onstop = async () => {
        try {
          const mimeType = recordedChunksRef.current[0]?.type || 'audio/webm';
          const blob = new Blob(recordedChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);

          const id = `recording_${Date.now()}`;
          const now = new Date();
          const name = `通话录音_${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}_${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`;

          const recording: Recording = {
            id,
            name,
            blob,
            url,
            duration,
            createdAt: now,
          };

          setRecordings(prev => [recording, ...prev]);
          cleanupRecording();
          resolve(recording);
        } catch (error) {
          console.error('Error processing recording:', error);
          cleanupRecording();
          resolve(null);
        }
      };

      mediaRecorderRef.current.stop();
    });
  }, [cleanupRecording, recordingDuration]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (durationTimerRef.current) {
        clearInterval(durationTimerRef.current);
        durationTimerRef.current = null;
      }
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      durationTimerRef.current = window.setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    }
  }, []);

  const playRecording = useCallback((id: string) => {
    const recording = recordings.find(r => r.id === id);
    if (!recording) return;

    stopPlayingInternal();

    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new AudioContext();
    }
    const ac = audioContextRef.current;

    blobToAudioBuffer(recording.blob, ac).then(audioBuffer => {
      const source = ac.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ac.destination);
      playSourceRef.current = source;

      source.onended = () => {
        stopPlayingInternal();
      };

      source.start(0);
      setIsPlaying(true);
      setCurrentPlayingId(id);
    }).catch(error => {
      console.error('Error playing recording:', error);
    });
  }, [recordings, stopPlayingInternal]);

  const stopPlaying = useCallback(() => {
    stopPlayingInternal();
  }, [stopPlayingInternal]);

  const deleteRecording = useCallback((id: string) => {
    if (currentPlayingId === id) {
      stopPlayingInternal();
    }
    setRecordings(prev => {
      const recording = prev.find(r => r.id === id);
      if (recording) {
        URL.revokeObjectURL(recording.url);
      }
      return prev.filter(r => r.id !== id);
    });
  }, [currentPlayingId, stopPlayingInternal]);

  const downloadRecording = useCallback((id: string) => {
    const recording = recordings.find(r => r.id === id);
    if (!recording) return;

    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new AudioContext();
    }
    const ac = audioContextRef.current;

    blobToAudioBuffer(recording.blob, ac).then(audioBuffer => {
      const wavBuffer = audioBufferToWav(audioBuffer);
      const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
      downloadBlob(wavBlob, `${recording.name}.wav`);
    }).catch(error => {
      console.error('Error converting to WAV:', error);
      downloadBlob(recording.blob, `${recording.name}.webm`);
    });
  }, [recordings]);

  useEffect(() => {
    return () => {
      cleanupRecording();
      stopPlayingInternal();
      recordings.forEach(r => URL.revokeObjectURL(r.url));
    };
  }, [cleanupRecording, stopPlayingInternal, recordings]);

  return {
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
  };
}
