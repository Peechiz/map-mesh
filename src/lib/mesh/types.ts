'use client';

import type { Color } from '@deck.gl/core';
import type { Feature, Polygon } from 'geojson';

/**
 * Unique identifier for meshes
 */
export type MeshId = string;

/**
 * Unique identifier for faces
 */
export type FaceId = string;

/**
 * Mesh shape type identifier
 */
export const MeshShapeType = 'Mesh' as const;

/**
 * Subdivision configuration for the mesh grid
 */
export interface MeshSubdivisions {
  /** Number of rows in the grid */
  rows: number;
  /** Number of columns in the grid */
  columns: number;
}

/**
 * Individual quad face within the mesh
 */
export interface MeshFace {
  /** Unique identifier for the face */
  id: FaceId;
  /** Indices into the gridPoints array forming a quad [topLeft, topRight, bottomRight, bottomLeft] */
  pointIndices: [number, number, number, number];
  /** Face fill color as RGBA array [r, g, b, a] where each value is 0-255 */
  color: Color;
  /** Optional label for the face */
  label?: string;
  /** Whether the face is active (affects rendering) */
  active: boolean;
}

/**
 * Properties for mesh features
 */
export interface MeshFeatureProperties {
  /** Mesh ID for correlation */
  meshId?: MeshId;
  /** Original polygon boundary coordinates */
  boundaryPolygon: Array<[number, number]>;
  /** Grid subdivision configuration */
  subdivisions: MeshSubdivisions;
  /** All grid vertices (boundary + interior) as [longitude, latitude] */
  gridPoints: Array<[number, number]>;
  /** Quad faces forming the mesh */
  faces: MeshFace[];
}

/**
 * GeoJSON Feature with mesh properties
 */
export interface MeshFeature extends Feature<Polygon> {
  properties: MeshFeatureProperties;
}

/**
 * Complete mesh shape following standard-toolkit pattern
 */
export interface MeshShape {
  /** Unique identifier */
  id: MeshId;
  /** Full mesh name used internally and in UI */
  name: string;
  /** Optional short display label shown on the map */
  label?: string;
  /** Shape type identifier */
  shape: typeof MeshShapeType;
  /** GeoJSON feature with mesh geometry and properties */
  feature: MeshFeature;
  /** UTC timestamp (only set when saved) */
  lastUpdated?: number;
  /** Whether the shape is locked for editing */
  locked?: boolean;
}

/**
 * Default color for new mesh faces
 */
export const DEFAULT_FACE_COLOR: Color = [100, 150, 200, 180];

/**
 * Default subdivisions for new meshes
 */
export const DEFAULT_SUBDIVISIONS: MeshSubdivisions = {
  rows: 3,
  columns: 3,
};

/**
 * Color for inactive faces
 */
export const INACTIVE_FACE_COLOR: Color = [150, 150, 150, 100];
