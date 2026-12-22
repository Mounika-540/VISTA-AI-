import { Component, ErrorInfo, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { ChevronDown, ChevronUp, RotateCcw, ShoppingBag } from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { BasketCameraPreset, BasketFinish, CartItem, Product } from '../types';
import { getProductById } from '../data/catalogue';

interface CartScene3DProps {
  cartItems: CartItem[];
  lastAddedId?: string | null;
  heightClass?: string;
  compact?: boolean;
  onSelectProduct?: (product: Product) => void;
  onOpenCart?: () => void;
}

const isSoftwareGl: boolean = (() => {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

const CAMERA_PRESETS: Record<
  BasketCameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  perspective: { pos: [4.2, 3.3, 4.9], target: [0, 0.52, 0], label: '3/4 View' },
  top: { pos: [0.01, 6.2, 2.1], target: [0, 0.35, 0], label: 'Top' },
  detail: { pos: [2.4, 1.9, 2.9], target: [0, 0.58, 0], label: 'Detail' },
};

const FINISH_STYLES: Record<
  BasketFinish,
  { label: string; frame: string; glass: string; accent: string; swatch: string; metalness: number }
> = {
  obsidian: {
    label: 'Obsidian',
    frame: '#1f2538',
    glass: '#0f172a',
    accent: '#22d3ee',
    swatch: '#1f2538',
    metalness: 0.72,
  },
  titanium: {
    label: 'Titanium',
    frame: '#94a3b8',
    glass: '#1e293b',
    accent: '#38bdf8',
    swatch: '#94a3b8',
    metalness: 0.88,
  },
  violet: {
    label: 'Violet',
    frame: '#5b3c96',
    glass: '#1e1040',
    accent: '#c084fc',
    swatch: '#7c3aed',
    metalness: 0.65,
  },
};

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  return null;
}

function ProductMiniModel({
  product,
  colorHex,
  position,
  index,
  isNew,
  onSelect,
}: {
  product: Product;
  colorHex: string;
  position: [number, number, number];
  index: number;
  isNew: boolean;
  onSelect?: (product: Product) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const velRef = useRef(0);
  const yRef = useRef(isNew ? position[1] + 2.6 : position[1] + 0.9);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (isNew) {
      yRef.current = position[1] + 2.8;
      velRef.current = -1.2;
    }
  }, [isNew, position]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const group = groupRef.current;
    if (!group) return;

    // Second-order damped spring drop into basket
    const targetY = position[1] + (hovered ? 0.14 : 0);
    const stiffness = 135;
    const damping = 13.5;
    const force = (targetY - yRef.current) * stiffness;
    velRef.current = (velRef.current + force * dt) * Math.exp(-damping * dt);
    yRef.current += velRef.current * dt;

    const idleBob = Math.sin(state.clock.elapsedTime * 1.4 + index * 1.1) * 0.014;
    group.position.set(position[0], yRef.current + idleBob, position[2]);
    group.rotation.y = THREE.MathUtils.damp(
      group.rotation.y,
      index * 0.42 + (hovered ? 0.45 : Math.sin(state.clock.elapsedTime * 0.6 + index) * 0.08),
      6,
      dt
    );
    const sTarget = hovered ? 1.12 : 1.0;
    const sc = THREE.MathUtils.damp(group.scale.x, sTarget, 8, dt);
    group.scale.setScalar(sc);
  });

  const accent = product.accentHex;
  const bodyColor = colorHex || '#283044';

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelect?.(product);
  };

  return (
    <group
      ref={groupRef}
      position={[position[0], position[1], position[2]]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {product.modelKind === 'headphones' && (
        <group position={[0, 0.24, 0]}>
          <mesh rotation={[0, 0, 0]} castShadow>
            <torusGeometry args={[0.24, 0.036, 12, 28, Math.PI]} />
            <meshStandardMaterial color="#8e99aa" metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[-0.22, -0.04, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.11, 0.085, 20]} />
            <meshStandardMaterial color={bodyColor} roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0.22, -0.04, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.11, 0.085, 20]} />
            <meshStandardMaterial color={bodyColor} roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[-0.255, -0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.078, 0.01, 10, 20]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'smartwatch' && (
        <group position={[0, 0.18, 0]}>
          <mesh rotation={[0, 0, 0]} castShadow>
            <torusGeometry args={[0.19, 0.035, 12, 24]} />
            <meshStandardMaterial color={bodyColor} roughness={0.68} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.135, 0.06, 24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.192, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.01, 24]} />
            <meshStandardMaterial color="#0b1021" emissive={accent} emissiveIntensity={0.32} roughness={0.08} metalness={0.4} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'sneaker' && (
        <group position={[0, 0.11, 0]} scale={[1.05, 1.05, 1.05]}>
          <mesh position={[0, -0.04, 0]} castShadow>
            <boxGeometry args={[0.56, 0.08, 0.24]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.78} metalness={0.05} />
          </mesh>
          <mesh position={[-0.06, 0.07, 0]} castShadow>
            <boxGeometry args={[0.38, 0.16, 0.21]} />
            <meshStandardMaterial color={bodyColor} roughness={0.85} metalness={0.08} />
          </mesh>
          <mesh position={[0.18, 0.04, 0]} rotation={[0, 0, -0.35]} castShadow>
            <boxGeometry args={[0.2, 0.11, 0.2]} />
            <meshStandardMaterial color={bodyColor} roughness={0.85} metalness={0.08} />
          </mesh>
          <mesh position={[-0.25, 0.02, 0]}>
            <boxGeometry args={[0.04, 0.06, 0.23]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'lamp' && (
        <group position={[0, 0.02, 0]}>
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.175, 0.08, 22]} />
            <meshStandardMaterial color={bodyColor} metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[-0.08, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.032, 0.56, 16]} />
            <meshStandardMaterial color={bodyColor} metalness={0.82} roughness={0.25} />
          </mesh>
          <mesh position={[0.07, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.18, 0.038, 16, 28]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.15} roughness={0.25} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'camera' && (
        <group position={[0, 0.17, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.26, 0.18]} />
            <meshStandardMaterial color={bodyColor} roughness={0.55} metalness={0.48} />
          </mesh>
          <mesh position={[0, 0.16, -0.01]} castShadow>
            <boxGeometry args={[0.18, 0.08, 0.14]} />
            <meshStandardMaterial color={bodyColor} roughness={0.42} metalness={0.62} />
          </mesh>
          <mesh position={[0, -0.01, 0.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.105, 0.115, 0.19, 24]} />
            <meshStandardMaterial color="#1f2937" metalness={0.78} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.01, 0.246]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.082, 0.082, 0.02, 24]} />
            <meshStandardMaterial color="#0f172a" emissive={accent} emissiveIntensity={0.45} metalness={0.95} roughness={0.05} />
          </mesh>
          <mesh position={[0.14, 0.15, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.045, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'speaker' && (
        <group position={[0, 0.27, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.19, 0.2, 0.48, 24]} />
            <meshStandardMaterial color={bodyColor} roughness={0.78} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.245, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.015, 22]} />
            <meshStandardMaterial color="#0b1020" emissive={accent} emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <torusGeometry args={[0.2, 0.012, 10, 24]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'earbuds' && (
        <group position={[0, 0.14, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.24, 0.16]} />
            <meshStandardMaterial color={bodyColor} roughness={0.3} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.04, 0.085]}>
            <boxGeometry args={[0.14, 0.018, 0.01]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[-0.08, 0.16, 0]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.6} />
          </mesh>
          <mesh position={[0.08, 0.16, 0]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.6} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'keyboard' && (
        <group position={[0, 0.08, 0]} rotation={[0.12, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.64, 0.075, 0.28]} />
            <meshStandardMaterial color={bodyColor} metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.046, 0]}>
            <boxGeometry args={[0.56, 0.032, 0.21]} />
            <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.2} />
          </mesh>
          <mesh position={[0.25, 0.06, -0.08]}>
            <cylinderGeometry args={[0.025, 0.025, 0.04, 16]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
          </mesh>
        </group>
      )}

      {product.modelKind === 'backpack' && (
        <group position={[0, 0.28, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.38, 0.48, 0.24]} />
            <meshStandardMaterial color={bodyColor} roughness={0.86} metalness={0.08} />
          </mesh>
          <mesh position={[0, -0.08, 0.13]} castShadow>
            <boxGeometry args={[0.3, 0.22, 0.06]} />
            <meshStandardMaterial color="#141827" roughness={0.72} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.06, 0.126]}>
            <boxGeometry args={[0.3, 0.018, 0.015]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
          </mesh>
        </group>
      )}

      {(product.modelKind === 'mouse' ||
        product.modelKind === 'glasses' ||
        product.modelKind === 'mug' ||
        product.modelKind === 'stand' ||
        product.modelKind === 'wallet') && (
        <group position={[0, 0.14, 0]}>
          {product.modelKind === 'mug' ? (
            <>
              <mesh castShadow>
                <cylinderGeometry args={[0.145, 0.135, 0.28, 22]} />
                <meshStandardMaterial color={bodyColor} roughness={0.55} metalness={0.15} />
              </mesh>
              <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.078, 0.02, 10, 18, Math.PI]} />
                <meshStandardMaterial color={bodyColor} roughness={0.55} metalness={0.15} />
              </mesh>
              <mesh position={[0, -0.145, 0]}>
                <cylinderGeometry args={[0.19, 0.19, 0.028, 22]} />
                <meshStandardMaterial color="#1e293b" emissive={accent} emissiveIntensity={0.4} metalness={0.6} roughness={0.3} />
              </mesh>
            </>
          ) : product.modelKind === 'mouse' ? (
            <>
              <mesh scale={[1, 0.58, 1.45]} castShadow>
                <sphereGeometry args={[0.14, 20, 16]} />
                <meshStandardMaterial color={bodyColor} roughness={0.32} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0.068, -0.06]}>
                <boxGeometry args={[0.032, 0.025, 0.08]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.85} />
              </mesh>
            </>
          ) : product.modelKind === 'glasses' ? (
            <group position={[0, 0.02, 0]}>
              <mesh position={[-0.13, 0, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.095, 0.015, 10, 22]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0.13, 0, 0]}>
                <torusGeometry args={[0.095, 0.015, 10, 22]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.02, 0]}>
                <boxGeometry args={[0.09, 0.016, 0.016]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} />
              </mesh>
            </group>
          ) : product.modelKind === 'stand' ? (
            <group position={[0, 0.14, 0]}>
              <mesh position={[0, -0.22, 0]} castShadow>
                <cylinderGeometry args={[0.19, 0.2, 0.04, 22]} />
                <meshStandardMaterial color={bodyColor} metalness={0.8} roughness={0.26} />
              </mesh>
              <mesh castShadow>
                <cylinderGeometry args={[0.032, 0.035, 0.42, 16]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.86} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.22, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.13, 0.024, 10, 20, Math.PI]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.65} />
              </mesh>
            </group>
          ) : (
            <group>
              <mesh castShadow>
                <boxGeometry args={[0.26, 0.055, 0.36]} />
                <meshStandardMaterial color={bodyColor} metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.03, 0.04]}>
                <boxGeometry args={[0.24, 0.012, 0.02]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.7} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
}

function ShoppingBasketRig({
  cartItems,
  finish,
  lastAddedId,
  onSelectProduct,
}: {
  cartItems: CartItem[];
  finish: BasketFinish;
  lastAddedId?: string | null;
  onSelectProduct?: (product: Product) => void;
}) {
  const basketRef = useRef<THREE.Group>(null);
  const pulseRef = useRef(0);
  const prevCountRef = useRef(cartItems.length);
  const style = FINISH_STYLES[finish];

  useEffect(() => {
    if (cartItems.length > prevCountRef.current || lastAddedId) {
      pulseRef.current = 1;
    }
    prevCountRef.current = cartItems.length;
  }, [cartItems.length, lastAddedId]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const group = basketRef.current;
    if (!group) return;

    pulseRef.current = THREE.MathUtils.damp(pulseRef.current, 0, 5.5, dt);
    const dropBounce = Math.sin(pulseRef.current * Math.PI * 2.5) * pulseRef.current * 0.09;
    const hover = Math.sin(state.clock.elapsedTime * 0.8) * 0.035;
    group.position.y = hover - Math.abs(dropBounce);
  });

  // Compute grid slots inside the basket for up to 12 displayed items
  const displayedItems = useMemo(() => {
    const expanded: { key: string; product: Product; colorHex: string; cartItemId: string }[] = [];
    cartItems.forEach((item) => {
      const product = getProductById(item.productId);
      if (!product) return;
      const copies = Math.min(item.quantity, 2);
      for (let i = 0; i < copies; i++) {
        expanded.push({
          key: `${item.id}_${i}`,
          product,
          colorHex: item.selectedHex,
          cartItemId: item.id,
        });
      }
    });
    return expanded.slice(0, 9);
  }, [cartItems]);

  const slotPositions = useMemo((): [number, number, number][] => {
    const slots: [number, number, number][] = [
      [-0.68, 0.14, 0.15],
      [0.02, 0.14, -0.18],
      [0.72, 0.14, 0.18],
      [-0.72, 0.14, -0.52],
      [0.7, 0.14, -0.52],
      [0.0, 0.14, 0.45],
      [-0.42, 0.62, -0.18],
      [0.42, 0.62, -0.18],
      [0.0, 0.85, 0.0],
    ];
    return slots;
  }, []);

  const cornerPosts: [number, number, number, number, number][] = [
    [-1.42, 0.56, -0.92, 0.08, -0.06],
    [1.42, 0.56, -0.92, -0.08, -0.06],
    [-1.42, 0.56, 0.92, 0.08, 0.06],
    [1.42, 0.56, 0.92, -0.08, 0.06],
  ];

  return (
    <group>
      {/* Floating architectural turntable pedestal */}
      <group position={[0, -0.18, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[2.55, 2.72, 0.14, 48]} />
          <meshStandardMaterial color="#100d26" roughness={0.5} metalness={0.58} />
        </mesh>
        <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.32, 2.38, 64]} />
          <meshStandardMaterial
            color={style.accent}
            emissive={style.accent}
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.071, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.68, 1.71, 64]} />
          <meshStandardMaterial
            color="#8b5cf6"
            emissive="#8b5cf6"
            emissiveIntensity={0.5}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Main articulated 3D basket */}
      <group ref={basketRef} position={[0, 0, 0]}>
        {/* Reinforced base tray */}
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.76, 0.12, 1.76]} />
          <meshStandardMaterial color={style.frame} roughness={0.38} metalness={style.metalness} />
        </mesh>

        {/* Ribbed floor inlay inside basket */}
        {[-0.55, -0.28, 0, 0.28, 0.55].map((z) => (
          <mesh key={z} position={[0, 0.115, z]} receiveShadow>
            <boxGeometry args={[2.46, 0.015, 0.09]} />
            <meshStandardMaterial color="#0b091c" roughness={0.7} metalness={0.25} />
          </mesh>
        ))}

        {/* Interior cyan glow perimeter */}
        <mesh position={[0, 0.125, 0.84]}>
          <boxGeometry args={[2.56, 0.025, 0.025]} />
          <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 0.125, -0.84]}>
          <boxGeometry args={[2.56, 0.025, 0.025]} />
          <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={1.1} />
        </mesh>

        {/* 4 structural corner pillars */}
        {cornerPosts.map(([x, y, z, rz, rx], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[rx, 0, rz]} castShadow>
            <cylinderGeometry args={[0.048, 0.042, 1.08, 16]} />
            <meshStandardMaterial color={style.frame} roughness={0.28} metalness={style.metalness} />
          </mesh>
        ))}

        {/* Horizontal lattice rails */}
        {[0.44, 0.76].map((y, idx) => {
          const sx = 2.86 + idx * 0.12;
          const sz = 1.84 + idx * 0.08;
          return (
            <group key={y} position={[0, y, 0]}>
              <mesh position={[0, 0, sz / 2]} castShadow>
                <boxGeometry args={[sx, 0.04, 0.04]} />
                <meshStandardMaterial color={style.frame} roughness={0.32} metalness={style.metalness} />
              </mesh>
              <mesh position={[0, 0, -sz / 2]} castShadow>
                <boxGeometry args={[sx, 0.04, 0.04]} />
                <meshStandardMaterial color={style.frame} roughness={0.32} metalness={style.metalness} />
              </mesh>
              <mesh position={[-sx / 2, 0, 0]} castShadow>
                <boxGeometry args={[0.04, 0.04, sz]} />
                <meshStandardMaterial color={style.frame} roughness={0.32} metalness={style.metalness} />
              </mesh>
              <mesh position={[sx / 2, 0, 0]} castShadow>
                <boxGeometry args={[0.04, 0.04, sz]} />
                <meshStandardMaterial color={style.frame} roughness={0.32} metalness={style.metalness} />
              </mesh>
            </group>
          );
        })}

        {/* Upper thick beveled rim frame */}
        <group position={[0, 1.08, 0]}>
          <mesh position={[0, 0, 0.99]} castShadow>
            <boxGeometry args={[3.14, 0.095, 0.095]} />
            <meshStandardMaterial color={style.frame} roughness={0.22} metalness={style.metalness} />
          </mesh>
          <mesh position={[0, 0, -0.99]} castShadow>
            <boxGeometry args={[3.14, 0.095, 0.095]} />
            <meshStandardMaterial color={style.frame} roughness={0.22} metalness={style.metalness} />
          </mesh>
          <mesh position={[-1.53, 0, 0]} castShadow>
            <boxGeometry args={[0.095, 0.095, 2.02]} />
            <meshStandardMaterial color={style.frame} roughness={0.22} metalness={style.metalness} />
          </mesh>
          <mesh position={[1.53, 0, 0]} castShadow>
            <boxGeometry args={[0.095, 0.095, 2.02]} />
            <meshStandardMaterial color={style.frame} roughness={0.22} metalness={style.metalness} />
          </mesh>
          {/* Accent rim trim */}
          <mesh position={[0, 0.052, 0.99]}>
            <boxGeometry args={[2.92, 0.016, 0.022]} />
            <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={0.95} />
          </mesh>
          <mesh position={[0, 0.052, -0.99]}>
            <boxGeometry args={[2.92, 0.016, 0.022]} />
            <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={0.95} />
          </mesh>
        </group>

        {/* Subtle translucent smoked glass side panels */}
        <mesh position={[0, 0.56, 0.93]} renderOrder={2}>
          <boxGeometry args={[2.9, 0.92, 0.02]} />
          <meshPhysicalMaterial
            color={style.glass}
            transparent
            opacity={0.24}
            roughness={0.08}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.56, -0.93]} renderOrder={2}>
          <boxGeometry args={[2.9, 0.92, 0.02]} />
          <meshPhysicalMaterial
            color={style.glass}
            transparent
            opacity={0.24}
            roughness={0.08}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-1.46, 0.56, 0]} renderOrder={2}>
          <boxGeometry args={[0.02, 0.92, 1.84]} />
          <meshPhysicalMaterial
            color={style.glass}
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[1.46, 0.56, 0]} renderOrder={2}>
          <boxGeometry args={[0.02, 0.92, 1.84]} />
          <meshPhysicalMaterial
            color={style.glass}
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>

        {/* Pivoting articulated carry handles */}
        {[-0.36, 0.36].map((zOff, i) => (
          <group key={zOff} position={[0, 1.09, zOff]} rotation={[i === 0 ? -0.34 : 0.34, 0, 0]}>
            <mesh position={[0, 0, 0]} castShadow>
              <torusGeometry args={[1.05, 0.036, 12, 36, Math.PI]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
            </mesh>
            {/* Ergonomic grip sleeve */}
            <mesh position={[0, 1.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.052, 0.052, 0.56, 16]} />
              <meshStandardMaterial color="#14182b" roughness={0.78} metalness={0.15} />
            </mesh>
            {/* Hinge lugs */}
            <mesh position={[-1.05, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.1, 14]} />
              <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={0.4} metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[1.05, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.058, 0.058, 0.1, 14]} />
              <meshStandardMaterial color={style.accent} emissive={style.accent} emissiveIntensity={0.4} metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Dynamic items dropped inside the basket */}
        {displayedItems.map((entry, idx) => (
          <ProductMiniModel
            key={entry.key}
            product={entry.product}
            colorHex={entry.colorHex}
            position={slotPositions[idx] ?? [0, 0.5, 0]}
            index={idx}
            isNew={entry.cartItemId === lastAddedId}
            onSelect={onSelectProduct}
          />
        ))}
      </group>
    </group>
  );
}

const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function CameraRig({
  preset,
  controlsRef,
  resetSignal,
}: {
  preset: BasketCameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  resetSignal: number;
}) {
  const { camera } = useThree();
  const activeTransition = useRef(true);

  useEffect(() => {
    activeTransition.current = true;
  }, [preset, resetSignal]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancel = () => {
      activeTransition.current = false;
    };
    controls.addEventListener('start', cancel);
    return () => controls.removeEventListener('start', cancel);
  }, [controlsRef]);

  useFrame((_, rawDelta) => {
    if (!activeTransition.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const goal = CAMERA_PRESETS[preset];
    _camGoal.set(...goal.pos);
    _targetGoal.set(...goal.target);

    camera.position.lerp(_camGoal, 1 - Math.exp(-5.5 * dt));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(_targetGoal, 1 - Math.exp(-5.5 * dt));
      controlsRef.current.update();
    }

    if (camera.position.distanceTo(_camGoal) < 0.04) {
      activeTransition.current = false;
    }
  });

  return null;
}

class SceneErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Graceful fallback handled by render
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function CartScene3D({
  cartItems,
  lastAddedId,
  heightClass = 'h-[360px]',
  compact = false,
  onSelectProduct,
  onOpenCart,
}: CartScene3DProps) {
  const [preset, setPreset] = useState<BasketCameraPreset>('perspective');
  const [finish, setFinish] = useState<BasketFinish>('obsidian');
  const [resetSignal, setResetSignal] = useState(0);
  const [controlsOpen, setControlsOpen] = useState(!compact);
  const [contextLost, setContextLost] = useState(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const itemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalValue = cartItems.reduce((sum, i) => {
    const p = getProductById(i.productId);
    return sum + (p ? p.price * i.quantity : 0);
  }, 0);

  const fallbackUi = (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#0d0a22] p-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
        <ShoppingBag className="h-7 w-7" />
      </div>
      <p className="mt-3 font-display text-base font-semibold text-white">
        {itemCount === 0 ? '3D Basket Ready' : `${itemCount} item${itemCount === 1 ? '' : 's'} in basket`}
      </p>
      <p className="mt-1 text-xs text-slate-400 tabular-nums">
        Total value: ${totalValue.toFixed(2)}
      </p>
      {onOpenCart && (
        <button
          type="button"
          onClick={onOpenCart}
          className="mt-4 rounded-lg bg-cyan-500/20 px-4 py-2 text-xs font-medium text-cyan-200 ring-1 ring-cyan-400/40"
        >
          Manage Cart
        </button>
      )}
    </div>
  );

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-violet-300/20 bg-[#0c0920] ${heightClass}`}
    >
      {/* Clean top HUD readout (solid translucent rgba, NO backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2">
        <div className="rounded-xl border border-white/10 bg-[#090717]/82 px-3 py-1.5">
          <div className="text-[11px] text-slate-400">Interactive 3D Basket</div>
          <div className="mt-0.5 flex items-baseline gap-2 font-mono text-xs font-semibold text-white tabular-nums">
            <span>
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-cyan-300">${totalValue.toFixed(2)}</span>
          </div>
        </div>

        {onOpenCart && (
          <button
            type="button"
            onClick={onOpenCart}
            className="pointer-events-auto rounded-lg border border-cyan-400/35 bg-[#090717]/85 px-3 py-1.5 text-xs font-medium text-cyan-200 whitespace-nowrap transition-colors hover:bg-cyan-500/20"
          >
            View Cart
          </button>
        )}
      </div>

      {/* Empty hint overlay when no items */}
      {itemCount === 0 && !contextLost && (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 z-10 flex justify-center">
          <span className="rounded-lg bg-[#090717]/78 px-3 py-1 text-[11px] text-slate-300">
            Add any product or ask the assistant to watch it drop in
          </span>
        </div>
      )}

      {/* 3D Canvas */}
      <SceneErrorBoundary fallback={fallbackUi}>
        {contextLost ? (
          fallbackUi
        ) : (
          <Canvas
            shadows={!isSoftwareGl}
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{ position: CAMERA_PRESETS.perspective.pos, fov: 36, near: 0.1, far: 60 }}
            gl={{
              antialias: !isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.15,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
              canvas.addEventListener('webglcontextrestored', () => {
                setContextLost(false);
              });
            }}
          >
            <color attach="background" args={['#0b081e']} />
            <fog attach="fog" args={['#0b081e', 9, 22]} />

            <StudioEnvironment />

            {/* Warm/Cool balanced 3-point studio lighting */}
            <hemisphereLight args={['#a5b4fc', '#1e1b4b', 0.95]} />
            <directionalLight
              position={[5, 8, 5]}
              intensity={2.4}
              color="#fff4e6"
              castShadow={!isSoftwareGl}
              shadow-mapSize={[1024, 1024]}
              shadow-bias={-0.0005}
              shadow-normalBias={0.02}
            />
            <directionalLight position={[-5, 4, -4]} intensity={1.35} color="#22d3ee" />
            <directionalLight position={[3, 2, -6]} intensity={0.95} color="#a78bfa" />

            <ShoppingBasketRig
              cartItems={cartItems}
              finish={finish}
              lastAddedId={lastAddedId}
              onSelectProduct={onSelectProduct}
            />

            <ContactShadows
              position={[0, -0.105, 0]}
              opacity={0.55}
              scale={9}
              blur={2.4}
              far={4}
              color="#05030e"
            />

            <OrbitControls
              ref={controlsRef}
              makeDefault
              enablePan={false}
              enableDamping={!isSoftwareGl}
              dampingFactor={0.06}
              autoRotate={!isSoftwareGl && itemCount > 0}
              autoRotateSpeed={0.55}
              minDistance={2.8}
              maxDistance={9.5}
              minPolarAngle={0.22}
              maxPolarAngle={Math.PI / 2 - 0.14}
            />

            <CameraRig preset={preset} controlsRef={controlsRef} resetSignal={resetSignal} />
          </Canvas>
        )}
      </SceneErrorBoundary>

      {/* Collapsible unified bottom control dock (solid rgba, NO backdrop-filter) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#090717]/88 px-2.5 py-0.5 text-[10px] font-medium text-slate-300 transition-colors hover:text-cyan-200"
        >
          {controlsOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          {controlsOpen ? 'Hide Controls' : '3D Controls'}
        </button>

        {controlsOpen && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-violet-300/20 bg-[#090717]/90 px-2.5 py-1.5">
            <div className="flex items-center gap-1">
              {(Object.keys(CAMERA_PRESETS) as BasketCameraPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    preset === key
                      ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
            </div>

            <span className="h-4 w-px bg-white/10" aria-hidden="true" />

            <div className="flex items-center gap-1.5">
              {(Object.keys(FINISH_STYLES) as BasketFinish[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  title={`${FINISH_STYLES[key].label} Basket Finish`}
                  aria-label={`${FINISH_STYLES[key].label} Basket Finish`}
                  onClick={() => setFinish(key)}
                  className={`h-4 w-4 rounded-full transition-transform ${
                    finish === key
                      ? 'scale-110 ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#090717]'
                      : 'ring-1 ring-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: FINISH_STYLES[key].swatch }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setPreset('perspective');
                setResetSignal((n) => n + 1);
              }}
              aria-label="Reset camera view"
              title="Reset view"
              className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
