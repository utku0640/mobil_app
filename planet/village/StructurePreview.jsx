import React from 'react';
import { Image } from 'react-native';
import STRUCTURE_ASSETS from './structureAssets';

export const PREVIEW_W = 56;
export const PREVIEW_H = 56;

export default function StructurePreview({ structureId }) {
  return (
    <Image
      source={STRUCTURE_ASSETS[structureId]}
      style={{ width: PREVIEW_W, height: PREVIEW_H }}
      resizeMode="contain"
    />
  );  
}
