import { useState, useRef, useCallback, useEffect } from 'react';
import type { ConnectionState, UseWebRTCResult } from '@/types/webrtc';

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 10,
};

const ICE_GATHERING_TIMEOUT = 5000;

export function useWebRTC(): UseWebRTCResult {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [localOffer, setLocalOffer] = useState('');
  const [localAnswer, setLocalAnswer] = useState('');
  const [remoteOffer, setRemoteOffer] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const ttsDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const ttsSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const ttsStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteRecordDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const remoteSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const durationTimerRef = useRef<number | null>(null);
  const ttsQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingTtsRef = useRef(false);

  const playNextTts = useCallback(() => {
    if (isPlayingTtsRef.current || ttsQueueRef.current.length === 0) return;
    if (!audioContextRef.current || !ttsDestinationRef.current) return;

    isPlayingTtsRef.current = true;
    const buffer = ttsQueueRef.current.shift()!;

    if (ttsSourceRef.current) {
      try {
        ttsSourceRef.current.stop();
      } catch (e) {}
      ttsSourceRef.current = null;
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(ttsDestinationRef.current);
    ttsSourceRef.current = source;

    source.onended = () => {
      isPlayingTtsRef.current = false;
      ttsSourceRef.current = null;
      playNextTts();
    };

    source.start(0);
  }, []);

  const cleanup = useCallback(() => {
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }

    if (ttsSourceRef.current) {
      try {
        ttsSourceRef.current.stop();
      } catch (e) {}
      ttsSourceRef.current = null;
    }

    ttsQueueRef.current = [];
    isPlayingTtsRef.current = false;

    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.ontrack = null;
        peerConnectionRef.current.onconnectionstatechange = null;
        peerConnectionRef.current.oniceconnectionstatechange = null;
        peerConnectionRef.current.onicegatheringstatechange = null;
        peerConnectionRef.current.close();
      } catch (e) {}
      peerConnectionRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {}
      });
      micStreamRef.current = null;
    }

    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }

    if (remoteSourceRef.current) {
      try {
        remoteSourceRef.current.disconnect();
      } catch (e) {}
      remoteSourceRef.current = null;
    }

    if (remoteRecordDestinationRef.current) {
      try {
        remoteRecordDestinationRef.current.disconnect();
      } catch (e) {}
      remoteRecordDestinationRef.current = null;
    }

    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch (e) {}
      });
      remoteStreamRef.current = null;
    }

    ttsDestinationRef.current = null;
    ttsStreamRef.current = null;

    setLocalOffer('');
    setLocalAnswer('');
    setRemoteOffer('');
    setIsMuted(false);
    setCallDuration(0);
    setConnectionState('closed');
  }, []);

  const initializeAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new AudioContext();
    }
    if (!ttsDestinationRef.current && audioContextRef.current) {
      ttsDestinationRef.current = audioContextRef.current.createMediaStreamDestination();
      ttsStreamRef.current = ttsDestinationRef.current.stream;
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  const startDurationTimer = useCallback(() => {
    setCallDuration(0);
    durationTimerRef.current = window.setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  }, []);

  const waitForIceGathering = useCallback((pc: RTCPeerConnection): Promise<void> => {
    return new Promise<void>((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }

      let timeoutId: number;
      const cleanupListeners = () => {
        if (timeoutId) clearTimeout(timeoutId);
        pc.removeEventListener('icegatheringstatechange', checkState);
      };

      const checkState = () => {
        if (pc.iceGatheringState === 'complete') {
          cleanupListeners();
          resolve();
        }
      };

      pc.addEventListener('icegatheringstatechange', checkState);
      timeoutId = window.setTimeout(() => {
        cleanupListeners();
        resolve();
      }, ICE_GATHERING_TIMEOUT);
    });
  }, []);

  const setupPeerConnectionListeners = useCallback((pc: RTCPeerConnection) => {
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        setConnectionState('connected');
        startDurationTimer();
      } else if (state === 'disconnected') {
        setConnectionState('disconnected');
      } else if (state === 'failed') {
        setConnectionState('failed');
      } else if (state === 'closed') {
        setConnectionState('closed');
      }
    };

    pc.oniceconnectionstatechange = () => {
      const iceState = pc.iceConnectionState;
      if (iceState === 'failed') {
        console.warn('ICE connection failed');
        setConnectionState('failed');
      } else if (iceState === 'disconnected') {
        setConnectionState('disconnected');
      }
    };

    pc.ontrack = (event) => {
      if (!remoteAudioRef.current) {
        remoteAudioRef.current = document.createElement('audio');
        remoteAudioRef.current.autoplay = true;
        remoteAudioRef.current.style.display = 'none';
        document.body.appendChild(remoteAudioRef.current);
      }
      if (event.streams[0]) {
        remoteStreamRef.current = event.streams[0];
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(e => console.error('Play error:', e));

        if (audioContextRef.current) {
          if (!remoteRecordDestinationRef.current) {
            remoteRecordDestinationRef.current = audioContextRef.current.createMediaStreamDestination();
          }
          if (!remoteSourceRef.current) {
            remoteSourceRef.current = audioContextRef.current.createMediaStreamSource(event.streams[0]);
            remoteSourceRef.current.connect(remoteRecordDestinationRef.current);
          }
        }
      }
    };
  }, [startDurationTimer]);

  const createOfferFn = useCallback(async () => {
    try {
      cleanup();
      setConnectionState('creating-offer');

      initializeAudioContext();

      peerConnectionRef.current = new RTCPeerConnection(ICE_CONFIG);
      const pc = peerConnectionRef.current;

      setupPeerConnectionListeners(pc);

      micStreamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current.getAudioTracks().forEach(track => {
        pc.addTrack(track, micStreamRef.current!);
      });

      if (ttsStreamRef.current) {
        ttsStreamRef.current.getAudioTracks().forEach(track => {
          pc.addTrack(track, ttsStreamRef.current!);
        });
      }

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false,
      });
      await pc.setLocalDescription(offer);

      await waitForIceGathering(pc);

      if (pc.localDescription) {
        setLocalOffer(JSON.stringify(pc.localDescription));
        setConnectionState('offer-created');
      }
    } catch (error) {
      console.error('Error creating offer:', error);
      setConnectionState('failed');
    }
  }, [cleanup, initializeAudioContext, setupPeerConnectionListeners, waitForIceGathering]);

  const acceptOfferFn = useCallback(async (offer: string) => {
    try {
      cleanup();
      setConnectionState('connecting');
      setRemoteOffer(offer);

      initializeAudioContext();

      peerConnectionRef.current = new RTCPeerConnection(ICE_CONFIG);
      const pc = peerConnectionRef.current;

      setupPeerConnectionListeners(pc);

      micStreamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current.getAudioTracks().forEach(track => {
        pc.addTrack(track, micStreamRef.current!);
      });

      if (ttsStreamRef.current) {
        ttsStreamRef.current.getAudioTracks().forEach(track => {
          pc.addTrack(track, ttsStreamRef.current!);
        });
      }

      const offerDesc = JSON.parse(offer);
      await pc.setRemoteDescription(new RTCSessionDescription(offerDesc));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await waitForIceGathering(pc);

      if (pc.localDescription) {
        setLocalAnswer(JSON.stringify(pc.localDescription));
        setConnectionState('waiting-answer');
      }
    } catch (error) {
      console.error('Error accepting offer:', error);
      setConnectionState('failed');
    }
  }, [cleanup, initializeAudioContext, setupPeerConnectionListeners, waitForIceGathering]);

  const acceptAnswerFn = useCallback(async (answer: string) => {
    try {
      if (!peerConnectionRef.current) {
        throw new Error('Peer connection not initialized');
      }

      setConnectionState('connecting');
      const answerDesc = JSON.parse(answer);
      await peerConnectionRef.current.setRemoteDescription(
        new RTCSessionDescription(answerDesc)
      );
    } catch (error) {
      console.error('Error accepting answer:', error);
      setConnectionState('failed');
    }
  }, []);

  const toggleMuteFn = useCallback(() => {
    if (micStreamRef.current) {
      const audioTracks = micStreamRef.current.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(prev => !prev);
    }
  }, []);

  const closeConnectionFn = useCallback(() => {
    cleanup();
    setTimeout(() => setConnectionState('idle'), 100);
  }, [cleanup]);

  const injectTtsAudioFn = useCallback((audioBuffer: AudioBuffer) => {
    if (!audioContextRef.current || !ttsDestinationRef.current) {
      initializeAudioContext();
    }

    ttsQueueRef.current.push(audioBuffer);
    playNextTts();
  }, [initializeAudioContext, playNextTts]);

  const getRecordableStreamsFn = useCallback((): MediaStream[] => {
    const streams: MediaStream[] = [];

    if (micStreamRef.current) {
      streams.push(micStreamRef.current);
    }
    if (ttsStreamRef.current) {
      streams.push(ttsStreamRef.current);
    }
    if (remoteRecordDestinationRef.current) {
      streams.push(remoteRecordDestinationRef.current.stream);
    }

    return streams;
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    connectionState,
    localOffer,
    localAnswer,
    remoteOffer,
    isMuted,
    callDuration,
    createOffer: createOfferFn,
    acceptOffer: acceptOfferFn,
    acceptAnswer: acceptAnswerFn,
    toggleMute: toggleMuteFn,
    closeConnection: closeConnectionFn,
    injectTtsAudio: injectTtsAudioFn,
    getRecordableStreams: getRecordableStreamsFn,
  };
}
