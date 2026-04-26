import { Image as RNImage } from 'react-native';

const ASSETS = {
  oil_well:     require('../../assets/structures/oil_well.png'),
  wind_turbine: require('../../assets/structures/wind_turbine.png'),
  dam:          require('../../assets/structures/dam.png'),
  refinery:     require('../../assets/structures/refinery.png'),
  thermal:      require('../../assets/structures/thermal.png'),
};

export const STRUCTURE_URIS = Object.fromEntries(
  Object.entries(ASSETS).map(([k, v]) => [k, RNImage.resolveAssetSource(v).uri])
);

export default ASSETS;
