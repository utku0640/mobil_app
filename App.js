import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import StarBackground2 from './background/StarBackground2';
import OreDisplay from './ores/OreDisplay';
import Planet from './planet/Planet';
import SolarSystemButton from './solar/SolarSystemButton';
import EnergyButton from './energy/EnergyButton';
import useOres from './ores/useOres';

export default function App() {
  const { amounts, spend } = useOres();

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: '#020815' }}>
        <StarBackground2 />
        <Planet amounts={amounts} spendOres={spend} />
        <OreDisplay amounts={amounts} />
        <EnergyButton />
        <SolarSystemButton amounts={amounts} />
      </View>
    </SafeAreaProvider>
  );
}