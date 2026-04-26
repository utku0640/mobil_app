import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ORES } from './oreData';

const VISIBLE_ORES = ORES.slice(0, 4);

export default function OreDisplay({ amounts }) {
  return (
    <View style={styles.container}>
      {VISIBLE_ORES.map(ore => (
        <View key={ore.id} style={styles.oreItem}>
          <Text style={styles.emoji}>{ore.emoji}</Text>
          <Text style={styles.count}>{amounts[ore.id]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  oreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 5,
  },
  emoji: {
    fontSize: 20,
  },
  count: {
    color: '#FFE082',
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 28,
    textAlign: 'right',
  },
});
