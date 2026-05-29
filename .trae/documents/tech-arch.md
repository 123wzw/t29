## 1. 架构设计

本应用采用纯前端架构，所有功能在浏览器端完成，无需后端服务器。WebRTC用于点对点音视频传输，WebAssembly承载Kokoro TTS模型进行本地语音合成。

```mermaid
graph TD
    A["浏览器"] --> B["WebRTC API"]
    A --> C["WebAssembly (Kokoro TTS)"]
    B --> D["RTCPeerConnection"]
    B --> E["MediaStream API"]
    C --> F["TTS音频合成"]
    F --> G["MediaStreamAudioDestinationNode"]
    G --> E
    E --> D
    D --> H["P2P网络传输"]
    I["手动SDP交换"] --> D
```

## 2. 技术描述

- **前端框架**: React@18 + TypeScript
- **构建工具**: Vite@5
- **样式方案**: TailwindCSS@3
- **WebRTC**: 原生RTCPeerConnection API
- **TTS引擎**: Kokoro TTS (WebAssembly版本)
- **音频处理**: Web Audio API
- **无后端**: 纯前端运行，用户手动交换SDP信令

## 3. 目录结构

```
src/
├── components/
│   ├── ConnectionPanel.tsx      # 连接控制面板
│   ├── SdpExchange.tsx          # SDP交换组件
│   ├── CallControls.tsx         # 通话控制组件
│   ├── TtsInput.tsx             # TTS输入组件
│   └── StatusIndicator.tsx      # 状态指示器
├── hooks/
│   ├── useWebRTC.ts             # WebRTC管理Hook
│   └── useTTS.ts                # TTS管理Hook
├── types/
│   └── webrtc.ts                # 类型定义
├── utils/
│   └── audio.ts                 # 音频处理工具
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 核心组件设计

### 4.1 useWebRTC Hook
```typescript
interface WebRTCState {
  connectionState: RTCPeerConnectionState;
  localOffer: string;
  remoteAnswer: string;
  isMuted: boolean;
}

interface WebRTCActions {
  createOffer: () => Promise<void>;
  setRemoteOffer: (offer: string) => Promise<void>;
  setRemoteAnswer: (answer: string) => Promise<void>;
  toggleMute: () => void;
  closeConnection: () => void;
  injectTtsAudio: (audioBuffer: AudioBuffer) => void;
}
```

### 4.2 useTTS Hook
```typescript
interface TTSState {
  isLoaded: boolean;
  isSpeaking: boolean;
  progress: number;
}

interface TTSActions {
  loadModel: () => Promise<void>;
  speak: (text: string) => Promise<AudioBuffer>;
  cancel: () => void;
}
```

## 5. 关键技术实现

### 5.1 WebRTC连接流程
1. 创建RTCPeerConnection，配置ICE服务器（使用公共STUN）
2. 获取用户媒体流（麦克风）并添加到连接
3. 创建AudioContext和MediaStreamAudioDestinationNode用于TTS音频注入
4. 将TTS目标节点的流也添加到连接
5. 生成Offer/Answer并手动交换
6. 监听ICE候选并包含在SDP中

### 5.2 TTS音频注入方案
- 创建AudioContext用于音频处理
- 使用Kokoro TTS WASM合成音频
- 将合成的AudioBuffer连接到MediaStreamAudioDestinationNode
- 将该节点的MediaStream添加到RTCPeerConnection的发送器中
- 通过WebRTC轨道实时传输到对端

### 5.3 音频混合
- 使用Web Audio API的ChannelMergerNode混合麦克风和TTS音频
- 或者使用两个独立的音频轨道分别传输
