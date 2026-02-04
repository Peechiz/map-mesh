'use client';

import { uuid } from '@accelint/core';
import type { Polygon } from 'geojson';
import type {
  MeshShape,
  MeshId,
  MeshSubdivisions,
  MeshFeature,
  MeshFace,
  FaceId,
} from './types';
import { MeshShapeType, DEFAULT_SUBDIVISIONS } from './types';
import { subdividePolygon, recalculateFaces } from './subdivision';
import { subdividePolygonWithBoundary } from './polygon-grid';

/**
 * Creates a new mesh shape from a polygon
 *
 * @param polygon - GeoJSON polygon coordinates
 * @param name - Name for the mesh
 * @param subdivisions - Optional subdivision configuration (defaults to 3x3)
 * @returns New mesh shape
 */
export function createMeshFromPolygon(
  polygon: Array<[number, number]>,
  name: string,
  subdivisions: MeshSubdivisions = DEFAULT_SUBDIVISIONS,
): MeshShape {
  const meshId = uuid() as MeshId;

  // Subdivide the polygon into grid (using boundary-conforming algorithm)
  const { gridPoints, faces } = subdividePolygonWithBoundary(polygon, subdivisions);

  // Create GeoJSON feature
  const feature: MeshFeature = {
    type: 'Feature',
    geometry: {
      type: 'Polygon',
      coordinates: [polygon],
    },
    properties: {
      meshId,
      boundaryPolygon: polygon,
      subdivisions,
      gridPoints,
      faces,
    },
  };

  return {
    id: meshId,
    name,
    shape: MeshShapeType,
    feature,
  };
}

/**
 * Updates mesh subdivisions and recalculates the grid
 *
 * @param mesh - Existing mesh
 * @param subdivisions - New subdivision configuration
 * @returns Updated mesh
 */
export function updateMeshSubdivisions(
  mesh: MeshShape,
  subdivisions: MeshSubdivisions,
): MeshShape {
  const { boundaryPolygon, faces: existingFaces } = mesh.feature.properties;

  // Regenerate grid with new subdivisions (using boundary-conforming algorithm)
  const { gridPoints, faces } = subdividePolygonWithBoundary(
    boundaryPolygon,
    subdivisions,
  );

  // Try to preserve existing face properties where possible
  const preservedFaces = recalculateFaces(gridPoints, subdivisions, existingFaces);

  return {
    ...mesh,
    feature: {
      ...mesh.feature,
      properties: {
        ...mesh.feature.properties,
        subdivisions,
        gridPoints,
        faces: preservedFaces,
      },
    },
  };
}

/**
 * Updates properties of a specific face
 *
 * @param mesh - Mesh containing the face
 * @param faceId - ID of the face to update
 * @param updates - Partial face properties to update
 * @returns Updated mesh
 */
export function updateFaceProperties(
  mesh: MeshShape,
  faceId: FaceId,
  updates: Partial<Omit<MeshFace, 'id' | 'pointIndices'>>,
): MeshShape {
  const { faces } = mesh.feature.properties;

  const updatedFaces = faces.map(face =>
    face.id === faceId ? { ...face, ...updates } : face,
  );

  return {
    ...mesh,
    feature: {
      ...mesh.feature,
      properties: {
        ...mesh.feature.properties,
        faces: updatedFaces,
      },
    },
  };
}

/**
 * Finds a face by ID in a mesh
 *
 * @param mesh - Mesh to search
 * @param faceId - Face ID to find
 * @returns Face if found, undefined otherwise
 */
export function findFaceById(
  mesh: MeshShape,
  faceId: FaceId,
): MeshFace | undefined {
  return mesh.feature.properties.faces.find(face => face.id === faceId);
}

/**
 * Gets the coordinates of a face as a polygon
 *
 * @param mesh - Mesh containing the face
 * @param faceId - Face ID
 * @returns Polygon coordinates or undefined if face not found
 */
export function getFacePolygon(
  mesh: MeshShape,
  faceId: FaceId,
): Array<[number, number]> | undefined {
  const face = findFaceById(mesh, faceId);
  if (!face) return undefined;

  const { gridPoints } = mesh.feature.properties;
  const [tl, tr, br, bl] = face.pointIndices;

  // Return as closed polygon (first point repeated at end)
  return [
    gridPoints[tl],
    gridPoints[tr],
    gridPoints[br],
    gridPoints[bl],
    gridPoints[tl],
  ];
}

/**
 * Moves a grid point to a new position
 * Recalculates all affected faces
 *
 * @param mesh - Mesh to modify
 * @param pointIndex - Index of the point to move
 * @param newPosition - New [longitude, latitude] position
 * @returns Updated mesh
 */
export function moveGridPoint(
  mesh: MeshShape,
  pointIndex: number,
  newPosition: [number, number],
): MeshShape {
  const { gridPoints, subdivisions, faces } = mesh.feature.properties;

  // Update grid point
  const updatedGridPoints = [...gridPoints];
  updatedGridPoints[pointIndex] = newPosition;

  // Faces don't need recalculation, just point positions changed
  return {
    ...mesh,
    feature: {
      ...mesh.feature,
      properties: {
        ...mesh.feature.properties,
        gridPoints: updatedGridPoints,
      },
    },
  };
}

/**
 * Gets all faces that contain a specific grid point
 *
 * @param mesh - Mesh to search
 * @param pointIndex - Grid point index
 * @returns Array of face IDs that use this point
 */
export function getFacesContainingPoint(
  mesh: MeshShape,
  pointIndex: number,
): FaceId[] {
  const { faces } = mesh.feature.properties;

  return faces
    .filter(face => face.pointIndices.includes(pointIndex))
    .map(face => face.id);
}
