import { useState, useCallback, useMemo } from 'react';
import { COLS, ROWS } from './isoUtils';
import { TILE_TYPES, STRUCTURE_COSTS, STRUCTURE_MAX } from './tileData';

// 20×20 dünya haritası düzeni
// I=kutup(buz)  W=deniz  G=kara  D=çöl
const WORLD_MAP = [
  'IIIIIIIIIIIIIIIIIIII', // 0  kuzey kutbu
  'IIWWWWWWWWWWWWWWWWII', // 1  arktik
  'WWGGGGWWWWGGGWWGGGWW', // 2  3 büyük kara kütlesi
  'WGGGGGGWWGGGGGWGGGGW', // 3  geniş kıtalar
  'WGGDDGGWWGGDDGWGGDGW', // 4  çöl yamaçları
  'WGGGGGGWWGGGGGWGGGGW', // 5
  'WWGGGGWWWWGGGWWWGGGW', // 6
  'WWWGGGWWWWWGGWWWWGGW', // 7
  'WWWWGGWWWWWGGWWWWWGW', // 8
  'WWWWWWWWWWWWGWWWWWWW', // 9  afrika güneyi
  'WWWWWWWWWWWWWWWWWWWW', // 10
  'WWWWWWWWWWWWWWWWWWWW', // 11
  'WWWWWWWWWWGGGWWWWWWW', // 12 avustralya
  'WWWWWWWWWWGGGGGWWWWW', // 13
  'WWWWWWWWWWWGGGWWWWWW', // 14
  'WWWWWWWWWWWWWWWWWWWW', // 15
  'WWWWWWWWWWWWWWWWWWWW', // 16
  'WWWWWWWWWWWWWWWWWWWW', // 17
  'IIIWWWWWWWWWWWWWWIII', // 18 güney kutbu yakını
  'IIIIIIIIIIIIIIIIIIII', // 19 güney kutbu
];

const CHAR_TO_TYPE = {
  'I': TILE_TYPES.ICE,
  'W': TILE_TYPES.WATER,
  'G': TILE_TYPES.GRASS,
  'D': TILE_TYPES.DIRT,
};

function buildTileTypes() {
  return WORLD_MAP.map(row =>
    row.split('').map(ch => CHAR_TO_TYPE[ch] || TILE_TYPES.WATER)
  );
}

function buildEmptyStructures() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export default function useVillageGrid({ amounts = {}, spendOres } = {}) {
  const [tileTypes]   = useState(buildTileTypes);
  const [structures, setStructures] = useState(buildEmptyStructures);

  // Count of each placed structure type — used by picker to show remaining slots
  const structureCounts = useMemo(() => {
    const counts = {};
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const s = structures[r][c];
        if (s) counts[s] = (counts[s] || 0) + 1;
      }
    }
    return counts;
  }, [structures]);

  const placeTile = useCallback((row, col, structureId) => {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
    const ttype = tileTypes[row][col];
    if (ttype === TILE_TYPES.WATER || ttype === TILE_TYPES.ICE) return false;

    // Same-tile: tile already occupied
    if (structures[row][col] !== null) return false;

    // Max-limit check
    const max = STRUCTURE_MAX[structureId];
    if (max !== undefined) {
      const count = structureCounts[structureId] || 0;
      if (count >= max) return false;
    }

    const cost = STRUCTURE_COSTS[structureId];
    if (!cost) return false;
    const canAfford = Object.entries(cost).every(([id, need]) => (amounts[id] || 0) >= need);
    if (!canAfford) return false;

    spendOres(cost);
    setStructures(prev => {
      const next = prev.map(r => [...r]);
      next[row][col] = structureId;
      return next;
    });
    return true;
  }, [tileTypes, structures, structureCounts, amounts, spendOres]);

  // Place without spending ore — used when moving an existing structure
  const placeFree = useCallback((row, col, structureId) => {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
    const ttype = tileTypes[row][col];
    if (ttype === TILE_TYPES.WATER || ttype === TILE_TYPES.ICE) return false;
    if (structures[row][col] !== null) return false;
    setStructures(prev => {
      const next = prev.map(r => [...r]);
      next[row][col] = structureId;
      return next;
    });
    return true;
  }, [tileTypes, structures]);

  const removeStructure = useCallback((row, col) => {
    setStructures(prev => {
      const next = prev.map(r => [...r]);
      next[row][col] = null;
      return next;
    });
  }, []);

  const moveStructure = useCallback((fromRow, fromCol, toRow, toCol) => {
    setStructures(prev => {
      const sid = prev[fromRow][fromCol];
      if (!sid) return prev;
      const ttype = tileTypes[toRow]?.[toCol];
      if (!ttype || ttype === TILE_TYPES.WATER || ttype === TILE_TYPES.ICE) return prev;
      if (prev[toRow][toCol] !== null) return prev;
      const next = prev.map(r => [...r]);
      next[fromRow][fromCol] = null;
      next[toRow][toCol] = sid;
      return next;
    });
  }, [tileTypes]);

  return { tileTypes, structures, placeTile, placeFree, removeStructure, moveStructure, structureCounts };
}
