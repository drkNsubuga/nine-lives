export type AssetKind = 'model' | 'texture' | 'audio' | 'font';

export interface AssetEntry {
  /** Stable id used by the loader, e.g. "bike". */
  id: string;
  kind: AssetKind;
  /** Path under public/, e.g. "models/bike.glb". */
  file: string;
  name: string;
  author: string;
  /** SPDX-like: CC0-1.0, CC-BY-4.0, OFL-1.1, MIT, own. */
  license: string;
  url: string;
  note?: string;
}


