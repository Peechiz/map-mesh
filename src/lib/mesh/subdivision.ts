'use client';

import type { MeshFace, MeshSubdivisions, FaceId } from './types';
import { DEFAULT_FACE_COLOR } from './types';

/**
 * Subdivides a polygon into a grid of quad faces
 *
 * Algorithm:
 * 1. Create a bounding rectangle around the polygon
 * 2. Subdivide the rectangle into rows x columns
 * 3. Generate grid points at intersections
 * 4. Create quad faces from adjacent grid points
 *
 * @param boundaryPolygon - Polygon coordinates as [longitude, latitude]
 * @param subdivisions - Number of rows and columns
 * @returns Object containing grid points and faces
 */
export function subdividePolygon(
  boundaryPolygon: Array<[number, number]>,
  subdivisions: MeshSubdivisions,
): {
  gridPoints: Array<[number, number]>;
  faces: MeshFace[];
} {
  const { rows, columns } = subdivisions;

  // Find bounding box
  const bounds = getBoundingBox(boundaryPolygon);

  // Generate grid points
  const gridPoints = generateGridPoints(bounds, rows, columns);

  // Create quad faces from grid
  const faces = generateQuadFaces(gridPoints, rows, columns);

  return { gridPoints, faces };
}

/**
 * Calculates the bounding box of a polygon
 */
function getBoundingBox(polygon: Array<[number, number]>): {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
} {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lon, lat] of polygon) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  return { minLon, maxLon, minLat, maxLat };
}

/**
 * Generates a grid of points within the bounding box
 *
 * Points are arranged in row-major order:
 * - Rows: horizontal divisions (latitude)
 * - Columns: vertical divisions (longitude)
 *
 * @param bounds - Bounding box
 * @param rows - Number of horizontal divisions
 * @param columns - Number of vertical divisions
 * @returns Array of grid points [longitude, latitude]
 */
function generateGridPoints(
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number },
  rows: number,
  columns: number,
): Array<[number, number]> {
  const { minLon, maxLon, minLat, maxLat } = bounds;
  const gridPoints: Array<[number, number]> = [];

  // We need (rows + 1) x (columns + 1) points to create rows x columns faces
  const numRows = rows + 1;
  const numCols = columns + 1;

  const lonStep = (maxLon - minLon) / columns;
  const latStep = (maxLat - minLat) / rows;

  // Generate points row by row (top to bottom)
  for (let row = 0; row < numRows; row++) {
    const lat = maxLat - row * latStep;

    for (let col = 0; col < numCols; col++) {
      const lon = minLon + col * lonStep;
      gridPoints.push([lon, lat]);
    }
  }

  return gridPoints;
}

/**
 * Generates quad faces from a grid of points
 *
 * Each face is defined by 4 point indices in clockwise order:
 * [topLeft, topRight, bottomRight, bottomLeft]
 *
 * @param gridPoints - Array of grid points
 * @param rows - Number of face rows
 * @param columns - Number of face columns
 * @returns Array of mesh faces
 */
function generateQuadFaces(
  gridPoints: Array<[number, number]>,
  rows: number,
  columns: number,
): MeshFace[] {
  const faces: MeshFace[] = [];
  const numCols = columns + 1;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      // Calculate indices for the four corners of this face
      const topLeft = row * numCols + col;
      const topRight = topLeft + 1;
      const bottomLeft = (row + 1) * numCols + col;
      const bottomRight = bottomLeft + 1;

      // Create face with clockwise winding and sequential label
      const faceNumber = row * columns + col + 1;
      const face: MeshFace = {
        id: generateFaceId(row, col),
        pointIndices: [topLeft, topRight, bottomRight, bottomLeft],
        color: DEFAULT_FACE_COLOR.slice() as typeof DEFAULT_FACE_COLOR,
        label: `Face ${faceNumber}`,
        active: true,
      };

      faces.push(face);
    }
  }

  return faces;
}

/**
 * Generates a unique face ID based on row and column
 */
function generateFaceId(row: number, col: number): FaceId {
  return `face-${row}-${col}`;
}

/**
 * Recalculates faces after grid points have been modified
 * Preserves existing face properties (color, label, active state)
 *
 * @param gridPoints - Updated grid points
 * @param subdivisions - Current subdivision configuration
 * @param existingFaces - Existing faces to preserve properties
 * @returns Updated faces array
 */
export function recalculateFaces(
  gridPoints: Array<[number, number]>,
  subdivisions: MeshSubdivisions,
  existingFaces: MeshFace[],
): MeshFace[] {
  const { rows, columns } = subdivisions;
  const newFaces = generateQuadFaces(gridPoints, rows, columns);

  // Preserve properties from existing faces
  const faceMap = new Map(existingFaces.map(f => [f.id, f]));

  return newFaces.map(face => {
    const existing = faceMap.get(face.id);
    if (existing) {
      return {
        ...face,
        color: existing.color,
        label: existing.label,
        active: existing.active,
      };
    }
    return face;
  });
}
