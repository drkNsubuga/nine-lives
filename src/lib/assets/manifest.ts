import type { AssetEntry } from './manifest.types';
import { MODELS } from './manifest.models';
import { AUDIO } from './manifest.audio';
import { FONTS } from './manifest.fonts';
import { TEXTURES } from './manifest.textures';
import { GENERATED } from './manifest.generated';
import { VOICE_LINES } from './manifest.voice';
import { HQ_MODELS } from './manifest.hq';
import { SKETCHFAB } from './manifest.sketchfab';
import { BACKDROPS } from './manifest.backdrops';
import { FX } from './manifest.fx';

export type { AssetEntry, AssetKind } from './manifest.types';

/**
 * Every shipped third-party or own asset. The build fails when an entry has a forbidden or unknown licence,
 * a missing file, or is missing from CREDITS.md. See scripts/assets.ts.
 */
export const MANIFEST: readonly AssetEntry[] = [...MODELS, ...TEXTURES, ...AUDIO, ...FONTS, ...GENERATED, ...BACKDROPS, ...SKETCHFAB, ...VOICE_LINES, ...HQ_MODELS, ...FX];
