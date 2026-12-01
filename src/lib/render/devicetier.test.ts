import { describe, expect, it } from 'vitest';
import { chooseAssetTier, type DeviceInfo } from './devicetier';

const laptop: DeviceInfo = { memoryGB: 8, cores: 8, mobile: false, maxTextureSize: 16384, saveData: false };
const phone: DeviceInfo = { memoryGB: 3, cores: 8, mobile: true, maxTextureSize: 4096, saveData: false };

describe('asset tier', () => {
  it('capable devices get the detailed models, low-memory phones the low-poly set', () => {
    expect(chooseAssetTier(laptop, 'auto', false)).toBe('hq');
    expect(chooseAssetTier(phone, 'auto', false)).toBe('lite');
    expect(chooseAssetTier({ ...phone, memoryGB: 8 }, 'auto', false)).toBe('hq');
  });
  it('the player and the network can always force the light set', () => {
    expect(chooseAssetTier(laptop, 'low', false)).toBe('lite');
    expect(chooseAssetTier(laptop, 'auto', true)).toBe('lite');
    expect(chooseAssetTier({ ...laptop, saveData: true }, 'high', false)).toBe('lite');
  });
  it('high quality asks for detail on 4 GB, never on 2 GB or a weak GPU', () => {
    expect(chooseAssetTier({ ...phone, memoryGB: 4 }, 'high', false)).toBe('hq');
    expect(chooseAssetTier({ ...phone, memoryGB: 2 }, 'high', false)).toBe('lite');
    expect(chooseAssetTier({ ...laptop, maxTextureSize: 2048 }, 'high', false)).toBe('lite');
  });
  it('unknown memory: laptops assume enough, phones do not', () => {
    expect(chooseAssetTier({ ...laptop, memoryGB: undefined }, 'auto', false)).toBe('hq');
    expect(chooseAssetTier({ ...phone, memoryGB: undefined }, 'auto', false)).toBe('lite');
  });
});
