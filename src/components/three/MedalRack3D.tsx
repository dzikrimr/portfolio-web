"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Achievement } from '@/db/schema';

const STAGGER_Y = [0.58, -0.45, 0.24, -0.78, -0.14, 0.46];

interface MedalInfo {
  isWinner: boolean;
  num: string;
  suffix: string;
  label: string;
}

function parseMedalInfo(rank: string, tier: string): MedalInfo {
  const r = (rank || '').toLowerCase();
  if (r.includes('1') || r.includes('first') || tier === 'gold') {
    return { isWinner: true, num: '1', suffix: 'st', label: 'WINNER' };
  }
  if (r.includes('2') || r.includes('second') || tier === 'silver') {
    return { isWinner: true, num: '2', suffix: 'nd', label: 'WINNER' };
  }
  if (r.includes('3') || r.includes('third') || tier === 'bronze') {
    return { isWinner: true, num: '3', suffix: 'rd', label: 'WINNER' };
  }
  return { isWinner: false, num: '', suffix: '', label: 'FINALIST' };
}

function createMedalFaceTexture(info: MedalInfo, isDarkTheme: boolean): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const useDarkMedal = info.isWinner ? !isDarkTheme : isDarkTheme;
  const bg = useDarkMedal ? '#0D0D10' : '#F4F4F0';
  const fg = useDarkMedal ? '#F7F7F4' : '#0A0A0B';
  const muted = useDarkMedal ? 'rgba(247,247,244,0.88)' : 'rgba(10,10,11,0.78)';
  const ring = useDarkMedal ? 'rgba(255,255,255,0.2)' : 'rgba(10,10,11,0.16)';

  const grad = ctx.createRadialGradient(
    size * 0.35,
    size * 0.3,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.52
  );
  if (useDarkMedal) {
    grad.addColorStop(0, '#27272E');
    grad.addColorStop(0.55, '#111115');
    grad.addColorStop(1, '#08080A');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.6, '#F2F2ED');
    grad.addColorStop(1, '#DCDCD5');
  }

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Inner engraved ring
  ctx.strokeStyle = ring;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textBaseline = 'alphabetic';

  if (info.isWinner) {
    ctx.font = '700 200px "Shippori Mincho", Georgia, serif';
    const numMetrics = ctx.measureText(info.num);
    ctx.font = '700 72px "Helvetica Neue", Helvetica, Arial, sans-serif';
    const sufMetrics = ctx.measureText(info.suffix);

    const totalW = numMetrics.width + sufMetrics.width + 6;
    const startX = size / 2 - totalW / 2;
    const baselineY = size * 0.56;

    ctx.textAlign = 'left';
    ctx.font = '700 200px "Shippori Mincho", Georgia, serif';
    ctx.fillText(info.num, startX, baselineY);

    ctx.font = '700 72px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText(info.suffix, startX + numMetrics.width + 6, baselineY);

    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = '800 56px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText(info.label, size / 2, size * 0.74);
  } else {
    const cx = size / 2;
    const cy = size * 0.41;
    const outerR = 82;
    const innerR = 36;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = '800 54px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText(info.label, size / 2, size * 0.74);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function createRibbonGradientTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const color = new THREE.Color(baseHex);
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);

  // Smooth fade to 0% opacity well before the top edge so it melts invisibly into the background
  const alphaGrad = ctx.createLinearGradient(0, 0, 0, 512);
  alphaGrad.addColorStop(0.0, `rgba(${r},${g},${b},0)`);
  alphaGrad.addColorStop(0.35, `rgba(${r},${g},${b},0)`);
  alphaGrad.addColorStop(0.62, `rgba(${r},${g},${b},0.38)`);
  alphaGrad.addColorStop(0.84, `rgba(${r},${g},${b},0.82)`);
  alphaGrad.addColorStop(1.0, `rgba(${r},${g},${b},0.98)`);

  ctx.clearRect(0, 0, 64, 512);
  ctx.fillStyle = alphaGrad;
  ctx.fillRect(0, 0, 64, 512);

  // Subtle woven sheen along center of strap
  const sheenGrad = ctx.createLinearGradient(0, 180, 0, 512);
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0.09)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(28, 180, 8, 332);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface Medal3DItemProps {
  achievement: Achievement;
  index: number;
  total: number;
  isDarkTheme: boolean;
  spotlightIndex: number | null;
  entranceTrigger?: boolean;
  visible?: boolean;
  onHover: (idx: number) => void;
  onSelect: (idx: number) => void;
}

const Medal3DItem = ({
  achievement,
  index,
  total,
  isDarkTheme,
  spotlightIndex,
  entranceTrigger = false,
  visible = true,
  onHover,
  onSelect,
}: Medal3DItemProps) => {
  const { viewport } = useThree();
  const outerGroupRef = useRef<THREE.Group>(null);
  const medalGroupRef = useRef<THREE.Group>(null);
  const ribbonGroupRef = useRef<THREE.Group>(null);
  const leftStrapRef = useRef<THREE.Mesh>(null);
  const rightStrapRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const frontMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const backMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const leftRibMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightRibMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const info = useMemo(
    () => parseMedalInfo(achievement.rank, achievement.tier),
    [achievement.rank, achievement.tier]
  );

  const faceTexture = useMemo(
    () => createMedalFaceTexture(info, isDarkTheme),
    [info, isDarkTheme]
  );

  const ribbonLeftColor = info.isWinner
    ? isDarkTheme
      ? '#C8C8CE'
      : '#26262C'
    : isDarkTheme
      ? '#52525E'
      : '#8E8E98';

  const ribbonRightColor = info.isWinner
    ? isDarkTheme
      ? '#ECECE8'
      : '#0A0A0B'
    : isDarkTheme
      ? '#3A3A44'
      : '#6C6C76';

  const ribbonLeftTex = useMemo(
    () => createRibbonGradientTexture(ribbonLeftColor),
    [ribbonLeftColor]
  );
  const ribbonRightTex = useMemo(
    () => createRibbonGradientTexture(ribbonRightColor),
    [ribbonRightColor]
  );

  useEffect(() => {
    return () => {
      faceTexture.dispose();
      ribbonLeftTex.dispose();
      ribbonRightTex.dispose();
    };
  }, [faceTexture, ribbonLeftTex, ribbonRightTex]);

  // Responsive layout: cascading row on desktop/tablet, single zig-zag row (distinct X per medal) on narrow mobile
  const isNarrow = viewport.width < 4.6 && total > 3;
  const radius = isNarrow
    ? info.isWinner
      ? 0.34
      : 0.3
    : info.isWinner
      ? 0.54
      : 0.45;
  const maxRadius = isNarrow ? 0.36 : 0.58;

  let xPos = 0;
  let restY = 0;
  if (isNarrow) {
    // Every medal gets its own X so no ribbon ever passes through another medal,
    // and neighbours alternate between a high and a low drop so medals never touch.
    const usableW = Math.max(1.8, viewport.width - maxRadius * 2.9);
    xPos = total <= 1 ? 0 : -usableW / 2 + (index / (total - 1)) * usableW;
    restY = index % 2 === 0 ? 0.62 : -0.78;
  } else {
    const usableWidth = Math.max(2.0, viewport.width - maxRadius * 3.4);
    xPos =
      total <= 1 ? 0 : -usableWidth / 2 + (index / (total - 1)) * usableWidth;
    const baseY = STAGGER_Y[index % STAGGER_Y.length];
    restY = info.isWinner ? Math.min(baseY, -0.18) : Math.max(baseY, 0.14);
  }
  const zPos = info.isWinner ? 0.22 : -0.12;

  // Fixed invisible anchor high at top of viewport
  const topAnchorY = viewport.height / 2 + 0.18;
  const restRibbonLen = Math.max(1.4, topAnchorY - (restY + radius));

  // Lift-and-drop spring-damper physics (ZERO idle floating!)
  const lastTriggerRef = useRef<number>(0);
  const hasEnteredRef = useRef<boolean>(false);
  const needsStaggerDrop = entranceTrigger !== undefined;
  const releasedRef = useRef<boolean>(!needsStaggerDrop);
  const startDropY = Math.min(2.4, Math.max(1.4, topAnchorY - restY + 0.2));
  const phys = useRef({
    yOffset: needsStaggerDrop ? startDropY : 0,
    vy: 0,
    xOffset: 0,
    vx: 0,
    rotZ: 0,
    vRotZ: 0,
    rotX: 0,
    vRotX: 0,
    rotY: 0,
    vRotY: 0,
  });

  // Release medals one by one from the top edge like dropping them from your hand
  useEffect(() => {
    if (!entranceTrigger || hasEnteredRef.current) return;
    hasEnteredRef.current = true;

    const timer = setTimeout(() => {
      releasedRef.current = true;
      const p = phys.current;
      const sideSign = index % 2 === 0 ? 1 : -1;
      p.yOffset = startDropY;
      p.vy = -1.6;
      p.vx = sideSign * 0.32;
      p.vRotZ = sideSign * 1.6;
      p.vRotX = -1.8;
      p.vRotY = sideSign * 2.4;
    }, index * 135);

    return () => clearTimeout(timer);
  }, [entranceTrigger, index, startDropY]);

  const metalSideColor = info.isWinner
    ? isDarkTheme
      ? '#D8D8D2'
      : '#1E1E24'
    : isDarkTheme
      ? '#34343E'
      : '#C8C8C0';

  const rimColor = info.isWinner
    ? isDarkTheme
      ? '#F4F4F0'
      : '#34343C'
    : isDarkTheme
      ? '#484854'
      : '#B6B6AE';

  const strapW = isNarrow ? 0.12 : info.isWinner ? 0.19 : 0.16;
  const strapAngle = isNarrow ? 0.05 : 0.11;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.04);
    const p = phys.current;

    // Hold unreleased medals cleanly hidden above the top edge until their stagger turn
    if (!releasedRef.current) {
      if (medalGroupRef.current) medalGroupRef.current.visible = false;
      if (ribbonGroupRef.current) ribbonGroupRef.current.visible = false;
      return;
    }
    if (medalGroupRef.current) medalGroupRef.current.visible = true;
    if (ribbonGroupRef.current) ribbonGroupRef.current.visible = true;

    // Vertical lift-and-drop physics:
    // Above rest (yOffset > 0): medal is lifted/dropping, pure gravity pulls it down!
    // Below rest (yOffset <= 0): taut ribbon catches the heavy medal with a strong elastic snap!
    if (p.yOffset > 0.0005) {
      // Gravity pulling dropped medal down
      p.vy += -17.5 * dt;
      p.vy *= Math.pow(0.76, dt);
    } else {
      // Taut ribbon elastic rebound when catching the falling medal
      const springForce = -p.yOffset * 185;
      const dampForce = -p.vy * 8.5;
      p.vy += (springForce + dampForce) * dt;
    }
    p.yOffset += p.vy * dt;
    // Hard ceiling ONLY on upward bounce so hover-spam never launches off-screen, while allowing high drop-in falls
    if (p.vy > 0 && p.yOffset > 0.34) {
      p.yOffset = 0.34;
      p.vy = 0;
    }

    // Horizontal & 3D rotational recoil from the catch jolt
    p.vx += (-p.xOffset * 58 - p.vx * 5.2) * dt;
    p.xOffset += p.vx * dt;

    p.vRotZ += (-p.rotZ * 62 - p.vRotZ * 4.6) * dt;
    p.rotZ += p.vRotZ * dt;

    p.vRotX += (-p.rotX * 72 - p.vRotX * 5.0) * dt;
    p.rotX += p.vRotX * dt;

    p.vRotY += (-p.rotY * 45 - p.vRotY * 4.2) * dt;
    p.rotY += p.vRotY * dt;

    // Clamp tiny residual micro-motion to exact 0 (true stillness at rest)
    if (
      Math.abs(p.yOffset) < 0.0004 &&
      Math.abs(p.vy) < 0.004 &&
      Math.abs(p.rotZ) < 0.0004 &&
      Math.abs(p.vRotZ) < 0.004 &&
      Math.abs(p.rotX) < 0.0004 &&
      Math.abs(p.rotY) < 0.0004
    ) {
      p.yOffset = 0;
      p.vy = 0;
      p.xOffset = 0;
      p.vx = 0;
      p.rotZ = 0;
      p.vRotZ = 0;
      p.rotX = 0;
      p.vRotX = 0;
      p.rotY = 0;
      p.vRotY = 0;
    }

    const currentY = restY + p.yOffset;
    const claspY = currentY + radius * Math.cos(p.rotX) - 0.04;
    const currentRibbonLen = Math.max(0.6, topAnchorY - claspY);
    const scaleY = currentRibbonLen / restRibbonLen;

    if (medalGroupRef.current) {
      medalGroupRef.current.position.set(p.xOffset, currentY, 0);
      medalGroupRef.current.rotation.set(p.rotX, p.rotY, p.rotZ);
    }

    if (ribbonGroupRef.current) {
      // Keep ribbon cleanly behind the medal's full 3D tilt envelope so it never clips through the front face
      const backZ = -0.16 - Math.abs(Math.sin(p.rotX)) * radius * 0.65;
      ribbonGroupRef.current.position.set(
        p.xOffset * 0.5,
        claspY + currentRibbonLen / 2,
        backZ
      );
      ribbonGroupRef.current.scale.set(1, scaleY, 1);
      ribbonGroupRef.current.rotation.set(0, 0, -p.xOffset * 0.22);
    }

    if (leftStrapRef.current && rightStrapRef.current) {
      const slackBow = Math.max(0, p.yOffset) * 0.14;
      leftStrapRef.current.rotation.z = strapAngle + slackBow;
      rightStrapRef.current.rotation.z = -(strapAngle + slackBow);
    }

    // Contextual spotlight when an achievement drawer is open:
    // Keep the opened medal sharp, prominent & forward; softly dim/recede the others
    const isSpotlit = spotlightIndex === index;
    const isDimmed = spotlightIndex !== null && spotlightIndex !== index;
    const targetZ = isSpotlit ? 0.58 : isDimmed ? -0.45 : zPos;
    const targetScale = isSpotlit ? 1.12 : isDimmed ? 0.92 : 1;
    const targetOpacity = isDimmed ? 0.16 : 1;
    const lerpFactor = 1 - Math.pow(0.004, dt);

    if (outerGroupRef.current) {
      outerGroupRef.current.position.z = THREE.MathUtils.lerp(
        outerGroupRef.current.position.z,
        targetZ,
        lerpFactor
      );
      const nextScale = THREE.MathUtils.lerp(
        outerGroupRef.current.scale.x,
        targetScale,
        lerpFactor
      );
      outerGroupRef.current.scale.setScalar(nextScale);
    }

    const mats = [
      coreMatRef.current,
      frontMatRef.current,
      backMatRef.current,
      rimMatRef.current,
      leftRibMatRef.current,
      rightRibMatRef.current,
    ];
    for (const m of mats) {
      if (!m) continue;
      m.opacity = THREE.MathUtils.lerp(m.opacity, targetOpacity, lerpFactor);
    }
  });

  const handlePointerOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(index);

    // Cooldown + rest-proximity check prevents self-retriggering mid-air when spamming hover
    const now = performance.now();
    const p = phys.current;
    if (now - lastTriggerRef.current < 480 || p.yOffset > 0.08) return;
    lastTriggerRef.current = now;

    // Realistic "lift & release" impulse:
    // Medal pops upward briefly (ribbon slackens), then drops under gravity and bounces taut!
    const sideSign = index % 2 === 0 ? 1 : -1;
    p.vy = 2.4;
    p.vx = sideSign * 0.48;
    p.vRotZ = sideSign * 1.9;
    p.vRotX = -2.2;
    p.vRotY = sideSign * 3.2;
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect(index);
  };

  const halfOffsetX = Math.sin(strapAngle) * (restRibbonLen / 2) + 0.03;

  return (
    <group ref={outerGroupRef} position={[xPos, 0, zPos]} visible={visible}>
      {/* Two-Strap V-Ribbon anchored at top, dynamically rising/falling with the medal */}
      <group
        ref={ribbonGroupRef}
        position={[0, restY + radius + restRibbonLen / 2 - 0.04, -0.16]}
      >
        {/* Left Strap */}
        <mesh
          ref={leftStrapRef}
          position={[-halfOffsetX, 0, -0.008]}
          rotation={[0, 0, strapAngle]}
        >
          <planeGeometry args={[strapW, restRibbonLen]} />
          <meshBasicMaterial
            ref={leftRibMatRef}
            map={ribbonLeftTex}
            transparent
            opacity={1}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Right Strap */}
        <mesh
          ref={rightStrapRef}
          position={[halfOffsetX, 0, 0.008]}
          rotation={[0, 0, -strapAngle]}
        >
          <planeGeometry args={[strapW, restRibbonLen]} />
          <meshBasicMaterial
            ref={rightRibMatRef}
            map={ribbonRightTex}
            transparent
            opacity={1}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Real 3D Metallic Medal Coin — Upright Front & Back Faces */}
      <group
        ref={medalGroupRef}
        position={[0, restY, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {/* Solid Metallic Cylinder Core */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius, radius, 0.1, 64]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color={metalSideColor}
            metalness={0.82}
            roughness={0.22}
            transparent
            opacity={1}
          />
        </mesh>

        {/* Front Upright Face (100% straight, zero 90° UV twist!) */}
        <mesh position={[0, 0, 0.052]}>
          <circleGeometry args={[radius * 0.96, 64]} />
          <meshStandardMaterial
            ref={frontMatRef}
            map={faceTexture}
            metalness={0.32}
            roughness={0.34}
            transparent
            opacity={1}
          />
        </mesh>

        {/* Back Upright Face */}
        <mesh position={[0, 0, -0.052]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[radius * 0.96, 64]} />
          <meshStandardMaterial
            ref={backMatRef}
            map={faceTexture}
            metalness={0.32}
            roughness={0.34}
            transparent
            opacity={1}
          />
        </mesh>

        {/* Outer Beveled Metallic Rim */}
        <mesh>
          <torusGeometry args={[radius, 0.042, 20, 64]} />
          <meshStandardMaterial
            ref={rimMatRef}
            color={rimColor}
            metalness={0.9}
            roughness={0.16}
            transparent
            opacity={1}
          />
        </mesh>
      </group>
    </group>
  );
};

interface MedalRack3DProps {
  achievements: Achievement[];
  onlyIndex?: number | null;
  hideIndex?: number | null;
  active?: boolean;
  entranceTrigger?: boolean;
  onHover: (idx: number) => void;
  onSelect: (idx: number) => void;
}

function CanvasWaker({ active, watchKey }: { active: boolean; watchKey: number | null }) {
  const { invalidate, setFrameloop } = useThree();
  useEffect(() => {
    setFrameloop(active ? 'always' : 'demand');
    invalidate();
  }, [active, watchKey, invalidate, setFrameloop]);
  return null;
}

export const MedalRack3D = ({
  achievements,
  onlyIndex = null,
  hideIndex = null,
  active = true,
  entranceTrigger,
  onHover,
  onSelect,
}: MedalRack3DProps) => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const checkDark = () => setIsDark(document.documentElement.classList.contains('dark'));
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      observer.disconnect();
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <div className="w-full h-[430px] sm:h-[420px] relative select-none">
      <Canvas
        frameloop={active ? 'always' : 'demand'}
        dpr={[1, 2]}
        camera={{ position: [0, -0.05, 7.6], fov: 36 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <CanvasWaker active={active} watchKey={onlyIndex} />
        <ambientLight intensity={isDark ? 1.05 : 1.15} />
        <directionalLight position={[4, 6, 7]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-5, -2, 5]} intensity={1.1} color="#e8e8ec" />
        <pointLight position={[0, 2, 4]} intensity={1.4} color="#ffffff" />

        {achievements.map((ach, idx) => {
          const isVisible =
            onlyIndex !== null
              ? idx === onlyIndex
              : hideIndex !== null
                ? idx !== hideIndex
                : true;
          return (
            <Medal3DItem
              key={ach.id}
              achievement={ach}
              index={idx}
              total={achievements.length}
              isDarkTheme={isDark}
              spotlightIndex={onlyIndex !== null && onlyIndex >= 0 ? onlyIndex : null}
              entranceTrigger={entranceTrigger}
              visible={isVisible}
              onHover={onHover}
              onSelect={onSelect}
            />
          );
        })}
      </Canvas>
    </div>
  );
};
