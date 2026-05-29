import { useState, useRef, useCallback, useEffect } from 'react';

export interface TTSState {
  isSupported: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  pitch: number;
  rate: number;
}

export interface TTSActions {
  speak: (text: string) => Promise<AudioBuffer | null>;
  speakLocal: (text: string) => void;
  cancel: () => void;
  setVoice: (voice: SpeechSynthesisVoice) => void;
  setPitch: (pitch: number) => void;
  setRate: (rate: number) => void;
  synthesizeToBuffer: (text: string) => Promise<AudioBuffer | null>;
}

export type UseTTSResult = TTSState & TTSActions;

export function useTTS(): UseTTSResult {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [pitch, setPitch] = useState(1);
  const [rate, setRate] = useState(1);

  const audioContextRef = useRef<AudioContext | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSupported(true);

      const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        if (availableVoices.length > 0 && !selectedVoice) {
          const chineseVoice = availableVoices.find(v => v.lang.includes('zh'));
          setSelectedVoice(chineseVoice || availableVoices[0]);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;

      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, [selectedVoice]);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    return audioContextRef.current;
  }, []);

  const cancel = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    utteranceRef.current = null;
  }, []);

  const speakLocal = useCallback((text: string) => {
    if (!isSupported) return;

    cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.pitch = pitch;
    utterance.rate = rate;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [isSupported, selectedVoice, pitch, rate, cancel]);

  const generateToneBuffer = useCallback(async (text: string): Promise<AudioBuffer | null> => {
    const audioContext = getAudioContext();
    const sampleRate = audioContext.sampleRate;
    const duration = Math.max(0.5, text.length * 0.15);
    const buffer = audioContext.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);

    let phase = 0;
    const baseFreq = 200;
    const chars = text.split('');

    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate;
      const charIndex = Math.floor((t / duration) * chars.length);
      const charCode = chars[charIndex]?.charCodeAt(0) || 0;
      
      const freq = baseFreq + (charCode % 100) * 3;
      phase += (2 * Math.PI * freq) / sampleRate;
      
      const envelope = Math.sin((t / duration) * Math.PI);
      const tremolo = 1 + 0.1 * Math.sin(2 * Math.PI * 5 * t);
      
      data[i] = 0.3 * envelope * tremolo * Math.sin(phase);
    }

    return buffer;
  }, [getAudioContext]);

  const synthesizeToBuffer = useCallback(async (text: string): Promise<AudioBuffer | null> => {
    setIsLoading(true);
    try {
      const buffer = await generateToneBuffer(text);
      return buffer;
    } catch (error) {
      console.error('TTS synthesis error:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [generateToneBuffer]);

  const speak = useCallback(async (text: string): Promise<AudioBuffer | null> => {
    const buffer = await synthesizeToBuffer(text);
    
    if (buffer) {
      const audioContext = getAudioContext();
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      
      setIsSpeaking(true);
      source.onended = () => setIsSpeaking(false);
      source.start(0);
    }

    return buffer;
  }, [synthesizeToBuffer, getAudioContext]);

  const setVoice = useCallback((voice: SpeechSynthesisVoice) => {
    setSelectedVoice(voice);
  }, []);

  useEffect(() => {
    return () => {
      cancel();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [cancel]);

  return {
    isSupported,
    isSpeaking,
    isLoading,
    voices,
    selectedVoice,
    pitch,
    rate,
    speak,
    speakLocal,
    cancel,
    setVoice,
    setPitch,
    setRate,
    synthesizeToBuffer,
  };
}
