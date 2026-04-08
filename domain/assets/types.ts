export interface AssetVec3 {
  x: number;
  y: number;
  z: number;
}

export interface AssetTransform {
  position: AssetVec3;
  rotation: AssetVec3;
  scale: AssetVec3;
}

export interface AssetMeta {
  displayName: string;
  clinicalName: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AssetThumbnail {
  thumbnailPath: string | null;
  width: number;
  height: number;
  updatedAt: string;
}

export interface AssetGeometrySource {
  type: 'phase-object' | 'layer' | 'legacy-reference' | 'manual';
  phaseKey: string | null;
  objectId: string | null;
  layerKey: string | null;
  elementId: string | null;
  elementFile: string | null;
}

export interface AssetDocument {
  schemaVersion: number;
  assetId: string;
  meta: AssetMeta;
  source: AssetGeometrySource;
  defaultTransform: AssetTransform;
  pivot: AssetVec3;
  thumbnail: AssetThumbnail | null;
}

export interface AssetLibraryItem {
  assetId: string;
  displayName: string;
  clinicalName: string;
  category: string;
  tags: string[];
  updatedAt: string;
  thumbnailPath: string | null;
}

export interface AssetLibraryIndex {
  schemaVersion: number;
  updatedAt: string;
  items: AssetLibraryItem[];
}

export interface AssetDeserializeResult {
  ok: boolean;
  asset: AssetDocument | null;
  issues: string[];
}
