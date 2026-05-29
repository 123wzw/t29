export type ConnectionState = 
  | 'idle'
  | 'creating-offer'
  | 'offer-created'
  | 'waiting-answer'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'failed'
  | 'closed';

export interface WebRTCState {
  connectionState: ConnectionState;
  localOffer: string;
  localAnswer: string;
  remoteOffer: string;
  isMuted: boolean;
  callDuration: number;
}

export interface WebRTCActions {
  createOffer: () => Promise<void>;
  acceptOffer: (offer: string) => Promise<void>;
  acceptAnswer: (answer: string) => Promise<void>;
  toggleMute: () => void;
  closeConnection: () => void;
  injectTtsAudio: (audioBuffer: AudioBuffer) => void;
  getRecordableStreams: () => MediaStream[];
}

export type UseWebRTCResult = WebRTCState & WebRTCActions;
