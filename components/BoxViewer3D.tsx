
import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows, Text } from '@react-three/drei';
import * as THREE from 'three';
import { BoxDimensions } from '../types';
import { calculatePanelDimensions } from '../utils/formulas';
import { COLORS } from '../constants';

interface BoxViewer3DProps {
  dimensions: BoxDimensions;
  foldProgress: number;
  autoCamera: boolean;
}

const FoldingPanel: React.FC<{
  width: number;
  height: number;
  thickness: number;
  rotation: [number, number, number];
  position: [number, number, number];
  color?: string;
  highlight?: boolean;
  label?: string;
  children?: React.ReactNode;
}> = ({ width, height, thickness, rotation, position, color = COLORS.BOARD, highlight, label, children }) => {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[width / 2, 0, 0]}>
        <boxGeometry args={[width, height, thickness]} />
        <meshStandardMaterial 
          color={highlight ? COLORS.GLUE : color} 
          roughness={0.8}
          metalness={0.1}
        />
        {label && (
          <Text
            position={[0, 0, thickness/2 + 0.05]}
            fontSize={height * 0.3}
            color="#000000"
            anchorX="center"
            anchorY="middle"
            font="https://fonts.gstatic.com/s/jetbrainsmono/v18/tDb32oWUg0MKqScQ7qzPP_v_S5S6f8_V.woff2"
          >
            {label}
          </Text>
        )}
      </mesh>
      {children}
    </group>
  );
};

const CameraDirector: React.FC<{ foldProgress: number; enabled: boolean }> = ({ foldProgress, enabled }) => {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(30, 25, 30));
  
  useFrame((state, delta) => {
    if (!enabled) return;

    if (foldProgress < 0.2) {
      targetPos.current.set(0, 40, 0); 
    } else if (foldProgress < 0.4) {
      targetPos.current.set(30, 20, 30);
    } else if (foldProgress < 0.7) {
      targetPos.current.set(-30, 15, 30);
    } else {
      targetPos.current.set(20, 25, 40);
    }

    camera.position.lerp(targetPos.current, delta * 3);
    camera.lookAt(0, 0, 0);
  });

  return null;
};

const BoxScene: React.FC<BoxViewer3DProps> = ({ dimensions, foldProgress, autoCamera }) => {
  const panels = useMemo(() => calculatePanelDimensions(dimensions), [dimensions]);
  
  const p1_angle = THREE.MathUtils.lerp(0, Math.PI / 2, Math.min(Math.max(foldProgress * 4.5, 0), 1));
  const p2_angle = THREE.MathUtils.lerp(0, Math.PI / 2, Math.min(Math.max((foldProgress - 0.22) * 4.5, 0), 1));
  const p3_angle = THREE.MathUtils.lerp(0, Math.PI / 2, Math.min(Math.max((foldProgress - 0.44) * 4.5, 0), 1));
  const tab_angle = THREE.MathUtils.lerp(0, Math.PI / 2, Math.min(Math.max((foldProgress - 0.66) * 4.5, 0), 1));
  const flap_angle = THREE.MathUtils.lerp(0, Math.PI / 2, Math.min(Math.max((foldProgress - 0.88) * 8.0, 0), 1));

  let stepText = "Step 1: Preparation";
  if (foldProgress > 0.05 && foldProgress <= 0.25) stepText = "Step 2: Folding Panel B";
  if (foldProgress > 0.25 && foldProgress <= 0.45) stepText = "Step 3: Folding Panel C";
  if (foldProgress > 0.45 && foldProgress <= 0.65) stepText = "Step 4: Folding Panel D";
  if (foldProgress > 0.65 && foldProgress <= 0.85) stepText = "Step 5: Sealing Glue Tab";
  if (foldProgress > 0.85) stepText = "Step 6: Closing Flaps";

  return (
    <>
      <CameraDirector foldProgress={foldProgress} enabled={autoCamera} />
      <group rotation={[0, -Math.PI / 4, 0]} position={[-panels.L_Panel / 2, 0, 0]}>
        {/* Panel A Base */}
        <FoldingPanel width={panels.L_Panel} height={panels.H_Panel} thickness={panels.thickness} position={[0, 0, 0]} rotation={[0, 0, 0]} label="A">
          {/* Top/Bottom Flaps A */}
          <FoldingPanel width={panels.L_Panel} height={panels.Flap_H} thickness={panels.thickness} position={[0, panels.H_Panel / 2, 0]} rotation={[-flap_angle, 0, 0]} color="#cbd5e1" />
          <FoldingPanel width={panels.L_Panel} height={panels.Flap_H} thickness={panels.thickness} position={[0, -panels.H_Panel / 2 - panels.Flap_H, 0]} rotation={[flap_angle, 0, 0]} color="#cbd5e1" />

          {/* Panel B */}
          <FoldingPanel width={panels.W_Panel} height={panels.H_Panel} thickness={panels.thickness} position={[panels.L_Panel, 0, 0]} rotation={[0, -p1_angle, 0]} label="B">
            {/* Panel C */}
            <FoldingPanel width={panels.L_Panel} height={panels.H_Panel} thickness={panels.thickness} position={[panels.W_Panel, 0, 0]} rotation={[0, -p2_angle, 0]} label="C">
              {/* Panel D */}
              <FoldingPanel width={panels.W_Panel} height={panels.H_Panel} thickness={panels.thickness} position={[panels.L_Panel, 0, 0]} rotation={[0, -p3_angle, 0]} label="D">
                {/* Glue Tab */}
                <FoldingPanel width={1.25} height={panels.H_Panel} thickness={panels.thickness} position={[panels.W_Panel, 0, 0]} rotation={[0, -tab_angle, 0]} highlight={foldProgress > 0.7 && foldProgress < 0.9} />
              </FoldingPanel>
            </FoldingPanel>
          </FoldingPanel>
        </FoldingPanel>
      </group>

      <Text position={[0, 18, -20]} fontSize={1.8} color="#0f172a" anchorX="center" font="https://fonts.gstatic.com/s/jetbrainsmono/v18/tDb32oWUg0MKqScQ7qzPP_v_S5S6f8_V.woff2">
        {stepText}
      </Text>
    </>
  );
};

export const BoxViewer3D: React.FC<BoxViewer3DProps> = ({ dimensions, foldProgress, autoCamera }) => {
  return (
    <div className="w-full h-full bg-slate-50 relative flex items-center justify-center">
      <Canvas shadows gl={{ antialias: true, preserveDrawingBuffer: true }} dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[30, 25, 30]} fov={40} />
        <OrbitControls enableDamping dampingFactor={0.05} minDistance={10} maxDistance={150} />
        <ambientLight intensity={1} />
        <spotLight position={[30, 40, 30]} angle={0.25} penumbra={1} intensity={2.5} castShadow />
        <BoxScene dimensions={dimensions} foldProgress={foldProgress} autoCamera={autoCamera} />
        <ContactShadows position={[0, -12, 0]} opacity={0.4} scale={120} blur={2.5} far={20} />
        <Environment preset="city" />
      </Canvas>
    </div>
  );
};
