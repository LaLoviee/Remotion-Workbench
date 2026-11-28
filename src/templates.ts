export interface CodeTemplate {
  id: string;
  label: string;
  description: string;
  recommendedWidth: number;
  recommendedHeight: number;
  recommendedFps: number;
  recommendedFrames: number;
  code: string;
}

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: 'swiss-kinetic',
    label: 'Kinetic Telemetry (Default)',
    description: 'Clean Swiss-grid motion graphics using remotion, @remotion/shapes, and lucide-react.',
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    recommendedFps: 30,
    recommendedFrames: 150,
    code: `import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Circle, Rect } from '@remotion/shapes';
import { ArrowUpRight, Layers } from 'lucide-react';

export const MyComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 140, mass: 0.8 },
  });

  const barSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const metricProgress = interpolate(frame, [18, 95], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const exitFade = interpolate(
    frame,
    [durationInFrames - 18, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const counterValue = Math.round(metricProgress * 240);
  const scanY = interpolate(frame, [0, durationInFrames], [-120, height + 120]);
  const titleOffset = interpolate(enter, [0, 1], [64, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0B0C0E',
        color: '#ECEEF2',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: Math.round(width * 0.075),
        opacity: exitFade,
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      {/* Horizontal telemetry scan line */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: scanY,
          height: 2,
          backgroundColor: 'rgba(255, 77, 46, 0.35)',
        }}
      />

      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #252932',
          paddingBottom: 24,
          zIndex: 2,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Layers size={28} color="#FF4D2E" strokeWidth={2.2} />
          <span
            style={{
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#A1A7B3',
            }}
          >
            SEQ // 01
          </span>
        </div>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 22,
            color: '#ECEEF2',
            border: '1px solid #2A2F3A',
            padding: '8px 16px',
            backgroundColor: '#13161B',
          }}
        >
          {String(frame).padStart(3, '0')}F · {fps}FPS
        </span>
      </div>

      {/* Main focal block */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 36,
          zIndex: 2,
          transform: \`translateY(\${titleOffset}px)\`,
          opacity: enter,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Circle radius={18} fill="#FF4D2E" />
          <span
            style={{
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#FF4D2E',
            }}
          >
            MOTION SYSTEM
          </span>
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: Math.round(Math.min(width, height) * 0.088),
            lineHeight: 0.96,
            fontWeight: 700,
            letterSpacing: '-0.03em',
          }}
        >
          PRECISION
          <br />
          FRAME
          <br />
          ENGINE.
        </h1>

        <p
          style={{
            margin: 0,
            maxWidth: 680,
            fontSize: 30,
            lineHeight: 1.4,
            color: '#9BA1AE',
          }}
        >
          Procedural typography, spring physics, and vector geometry rendered directly to H.264 MP4.
        </p>

        {/* Data readout card */}
        <div
          style={{
            marginTop: 12,
            border: '1px solid #252932',
            backgroundColor: '#121419',
            padding: 36,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            transform: \`scale(\${interpolate(barSpring, [0, 1], [0.94, 1])})\`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 20, letterSpacing: '0.12em', color: '#8A919E' }}>
              THROUGHPUT INDEX
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 64, fontWeight: 700, fontFamily: 'monospace' }}>
                {counterValue}
              </span>
              <ArrowUpRight size={34} color="#22C55E" />
            </div>
          </div>

          <div
            style={{
              width: '100%',
              height: 16,
              backgroundColor: '#1C2028',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: \`\${Math.round(metricProgress * 100)}%\`,
                height: '100%',
                backgroundColor: '#FF4D2E',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Rect width={120} height={8} fill="#ECEEF2" />
            <span style={{ fontFamily: 'monospace', fontSize: 20, color: '#8A919E' }}>
              {width}×{height}
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
`,
  },
  {
    id: 'transitions-scenes',
    label: 'Multi-Scene Transitions',
    description: 'Uses @remotion/transitions TransitionSeries with slide & fade presets.',
    recommendedWidth: 1920,
    recommendedHeight: 1080,
    recommendedFps: 30,
    recommendedFrames: 180,
    code: `import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { slide } from '@remotion/transitions/slide';
import { fade } from '@remotion/transitions/fade';
import { Triangle, Star } from '@remotion/shapes';
import { Zap } from 'lucide-react';

const SceneA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#111317',
        justifyContent: 'center',
        alignItems: 'center',
        color: '#ECEEF2',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ transform: \`scale(\${s})\`, display: 'flex', alignItems: 'center', gap: 36 }}>
        <Triangle length={120} direction="right" fill="#FF4D2E" />
        <div>
          <div style={{ fontSize: 24, letterSpacing: '0.2em', color: '#8E95A3' }}>SCENE 01</div>
          <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: '-0.03em' }}>KINETIC</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneB: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#ECEEF2',
        justifyContent: 'center',
        alignItems: 'center',
        color: '#0B0C0E',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ transform: \`translateY(\${(1 - s) * 60}px)\`, display: 'flex', alignItems: 'center', gap: 28 }}>
        <Zap size={76} color="#FF4D2E" strokeWidth={2.4} />
        <div>
          <div style={{ fontSize: 24, letterSpacing: '0.2em', color: '#525866' }}>SCENE 02</div>
          <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: '-0.03em' }}>TRANSITION</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SceneC: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#FF4D2E',
        justifyContent: 'center',
        alignItems: 'center',
        color: '#0B0C0E',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, transform: \`rotate(\${frame * 0.4}deg)\` }}>
        <Star points={5} innerRadius={35} outerRadius={75} fill="#0B0C0E" />
      </div>
      <div style={{ marginTop: 28, fontSize: 64, fontWeight: 800, letterSpacing: '-0.02em' }}>
        READY TO RENDER
      </div>
    </AbsoluteFill>
  );
};

export const MyComposition: React.FC = () => {
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={65}>
        <SceneA />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: 'from-right' })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence durationInFrames={65}>
        <SceneB />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence durationInFrames={80}>
        <SceneC />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
`,
  },
  {
    id: 'three-wireframe',
    label: 'Three.js Procedural 3D',
    description: 'Uses three WebGLRenderer synchronized deterministically to useCurrentFrame().',
    recommendedWidth: 1080,
    recommendedHeight: 1080,
    recommendedFps: 30,
    recommendedFrames: 150,
    code: `import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';

export const MyComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    mesh: THREE.Mesh;
    wire: THREE.LineSegments;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x0b0c0e, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.8, 4.6);
    camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xff4d2e, 1.8);
    rim.position.set(-4, -2, 2);
    scene.add(rim);

    const geo = new THREE.IcosahedronGeometry(1.35, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1b1f27,
      roughness: 0.35,
      metalness: 0.75,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const edges = new THREE.EdgesGeometry(geo);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xff4d2e });
    const wire = new THREE.LineSegments(edges, lineMat);
    wire.scale.setScalar(1.01);
    scene.add(wire);

    stateRef.current = { renderer, scene, camera, mesh, wire };

    return () => {
      geo.dispose();
      mat.dispose();
      edges.dispose();
      lineMat.dispose();
      renderer.dispose();
      stateRef.current = null;
    };
  }, [width, height]);

  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    const t = (frame / durationInFrames) * Math.PI * 2;
    st.mesh.rotation.y = t;
    st.mesh.rotation.x = Math.sin(t) * 0.45;
    st.wire.rotation.copy(st.mesh.rotation);
    st.renderer.render(st.scene, st.camera);
  }, [frame, durationInFrames]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0C0E' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      <div
        style={{
          position: 'absolute',
          left: 48,
          bottom: 48,
          fontFamily: 'monospace',
          fontSize: 22,
          color: '#ECEEF2',
          letterSpacing: '0.12em',
        }}
      >
        THREE.JS // FRAME {String(frame).padStart(3, '0')}
      </div>
    </AbsoluteFill>
  );
};
`,
  },
  {
    id: 'auto-voice-id',
    label: 'Auto-TTS Indonesian Dialogue',
    description: 'Uses <AutoVoice> + useAutoVoiceTimeline so voice, subtitles, and video duration always sync automatically.',
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    recommendedFps: 30,
    recommendedFrames: 240,
    code: `import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { AutoVoice, TTS_VOICES, useAutoVoiceTimeline } from '@workbench/tts';
import { Mic } from 'lucide-react';

const DIALOGUE_LINES = [
  {
    text: 'Halo semuanya! Selamat datang di Remotion Workbench dengan Auto Text to Speech.',
    voice: TTS_VOICES.ARDI,
    playbackRate: 1.0,
  },
  {
    text: 'Suara, durasi video, dan subtitle sekarang otomatis sinkron tanpa balapan atau kepotong.',
    voice: TTS_VOICES.GADIS,
    playbackRate: 1.0,
  },
];

export const MyComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const timeline = useAutoVoiceTimeline(DIALOGUE_LINES, {
    gapInSeconds: 0.25,
    tailInSeconds: 0.4,
  });

  const activeLine = timeline.displayLine ?? timeline.items[0];
  const isSecondSpeaker = activeLine?.index === 1;
  const activeSpeaker = isSecondSpeaker
    ? 'Gadis · id-ID-GadisNeural'
    : 'Ardi · id-ID-ArdiNeural';

  const cardIn = spring({
    frame: frame - (activeLine?.startFrame ?? 0),
    fps,
    config: { damping: 16, stiffness: 130 },
  });

  const pulse = timeline.isSpeaking ? 0.75 + Math.sin(frame * 0.35) * 0.25 : 0.4;
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0B0C0E',
        color: '#ECEEF2',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: 72,
        justifyContent: 'space-between',
      }}
    >
      {/* Auto-Synced TTS Audio Tracks */}
      {timeline.items.map((item) => (
        <AutoVoice
          key={item.index}
          text={item.text}
          voice={item.voice}
          startFrom={item.startFrame}
          durationInFrames={item.durationInFrames}
          playbackRate={item.playbackRate}
          volume={1}
        />
      ))}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Mic size={30} color="#FF4D2E" />
          <span style={{ fontSize: 24, letterSpacing: '0.16em', color: '#9BA1AE' }}>
            AUTO-TTS STUDIO
          </span>
        </div>
        <span style={{ fontFamily: 'monospace', fontSize: 22, color: '#7D8596' }}>
          {String(frame).padStart(3, '0')} / {timeline.totalDurationInFrames}F
        </span>
      </div>

      <div
        style={{
          border: '1px solid #252932',
          backgroundColor: '#12151C',
          padding: 48,
          transform: \`translateY(\${(1 - cardIn) * 24}px)\`,
          opacity: 0.4 + cardIn * 0.6,
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: isSecondSpeaker ? '#38BDF8' : '#FF4D2E',
                opacity: pulse,
              }}
            />
            <span style={{ fontFamily: 'monospace', fontSize: 24, color: '#A1A7B3' }}>
              {activeSpeaker}
            </span>
          </div>
          {activeLine && (
            <span style={{ fontFamily: 'monospace', fontSize: 20, color: '#7D8596' }}>
              {activeLine.durationInSeconds.toFixed(2)}s
            </span>
          )}
        </div>

        <p style={{ margin: 0, fontSize: 52, lineHeight: 1.25, fontWeight: 700 }}>
          “{activeLine?.text ?? ''}”
        </p>
      </div>

      <div style={{ width: '100%', height: 10, backgroundColor: '#1B1F28' }}>
        <div
          style={{
            width: \`\${progress}%\`,
            height: '100%',
            backgroundColor: isSecondSpeaker ? '#38BDF8' : '#FF4D2E',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
`,
  },
];
