import { useState, useEffect, useCallback } from 'react';
import { ORES } from './oreData';

export default function useOres() {
  const [amounts, setAmounts] = useState(
    Object.fromEntries(ORES.map(ore => [ore.id, 0]))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setAmounts(prev => {
        const next = { ...prev };
        ORES.forEach(ore => { next[ore.id] = prev[ore.id] + ore.rate; });
        return next;
      });
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const spend = useCallback((costs) => {
    setAmounts(prev => {
      const canAfford = Object.entries(costs).every(([id, need]) => (prev[id] || 0) >= need);
      if (!canAfford) return prev;
      const next = { ...prev };
      Object.entries(costs).forEach(([id, need]) => { next[id] -= need; });
      return next;
    });
  }, []);

  return { amounts, spend };
}
