
import { BoxDimensions, MaterialProperties, StructuralAnalysis } from '../types';
import { MATERIAL_DATA, GLUE_TAB_WIDTH } from '../constants';

export const calculateFoldAllowance = (thickness: number) => 4 * thickness;

export const calculatePanelDimensions = (dims: BoxDimensions) => {
  const mat = MATERIAL_DATA[dims.flute];
  const FA = calculateFoldAllowance(mat.thickness);
  
  const L_Panel = dims.length + FA;
  const W_Panel = dims.width + FA;
  const H_Panel = dims.height;
  
  // Professional flap height is half the width to meet in the middle
  const Flap_H = (dims.width / 2) + (mat.thickness / 2);

  // Slot width for folding clearance - typically material thickness
  const Slot_Width = mat.thickness * 1.5;

  return {
    L_Panel,
    W_Panel,
    H_Panel,
    Flap_H,
    Slot_Width,
    totalWidth: GLUE_TAB_WIDTH + (L_Panel * 2) + (W_Panel * 2),
    totalHeight: H_Panel + (Flap_H * 2),
    thickness: mat.thickness
  };
};

export const performStructuralAnalysis = (dims: BoxDimensions): StructuralAnalysis => {
  const mat = MATERIAL_DATA[dims.flute];
  const perimeter = 2 * (dims.length + dims.width);
  
  const bctValue = 5.87 * mat.ect * Math.sqrt(perimeter * mat.thickness);
  const safetyFactor = 3;
  const maxLoad = bctValue / safetyFactor;

  return {
    bctValue,
    maxLoad,
    safetyFactor,
    isSafe: true
  };
};
