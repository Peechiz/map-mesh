'use client';

import type { MeshFace, MeshSubdivisions, FaceId } from './types';
import { DEFAULT_FACE_COLOR } from './types';

/**
 * Subdivides a polygon into a grid that preserves the boundary shape
 *
 * The algorithm maps the polygon to a parameter space and creates a regular grid
 * that conforms to the actual polygon boundary.
 */
export function subdividePolygonWithBoundary(
  boundaryPolygon: Array<[number, number]>,
  subdivisions: MeshSubdivisions,
): {
  gridPoints: Array<[number, number]>;
  faces: MeshFace[];
} {
  const { rows, columns } = subdivisions;

  // Close the polygon if not already closed
  const polygon = [...boundaryPolygon];
  if (
    polygon[0][0] !== polygon[polygon.length - 1][0] ||
    polygon[0][1] !== polygon[polygon.length - 1][1]
  ) {
    polygon.push([...polygon[0]]);
  }

  // Sample boundary points uniformly around the perimeter
  const boundaryPoints = samplePolygonBoundary(polygon, rows, columns);

  // Create interior grid points using transfinite interpolation
  const gridPoints = createGridWithBoundary(boundaryPoints, rows, columns);

  // Generate faces
  const faces = generateQuadFaces(gridPoints, rows, columns);

  return { gridPoints, faces };
}

/**
 * Sample points uniformly around the polygon perimeter to form grid boundary
 * Returns points arranged as a grid boundary: top edge, right edge, bottom edge, left edge
 */
function samplePolygonBoundary(
  polygon: Array<[number, number]>,
  rows: number,
  columns: number,
): {
  top: Array<[number, number]>;
  right: Array<[number, number]>;
  bottom: Array<[number, number]>;
  left: Array<[number, number]>;
} {
  // Calculate total perimeter length
  let totalLength = 0;
  const segmentLengths: number[] = [];

  for (let i = 0; i < polygon.length - 1; i++) {
    const dx = polygon[i + 1][0] - polygon[i][0];
    const dy = polygon[i + 1][1] - polygon[i][1];
    const length = Math.sqrt(dx * dx + dy * dy);
    segmentLengths.push(length);
    totalLength += length;
  }

  // Calculate how many points we need total
  const totalBoundaryPoints = 2 * (rows + columns + 2) - 4; // Perimeter of grid

  // Sample points uniformly along the polygon perimeter
  const sampledPoints: Array<[number, number]> = [];
  const targetSpacing = totalLength / totalBoundaryPoints;

  let currentLength = 0;
  let segmentIndex = 0;
  let segmentStart = 0;

  sampledPoints.push([...polygon[0]]);

  for (let i = 1; i < totalBoundaryPoints; i++) {
    const targetLength = i * targetSpacing;

    // Find the segment containing this target length
    while (segmentStart + segmentLengths[segmentIndex] < targetLength && segmentIndex < segmentLengths.length - 1) {
      segmentStart += segmentLengths[segmentIndex];
      segmentIndex++;
    }

    // Interpolate within the segment
    const segmentLength = segmentLengths[segmentIndex];
    const t = (targetLength - segmentStart) / segmentLength;

    const p0 = polygon[segmentIndex];
    const p1 = polygon[segmentIndex + 1];

    const lon = p0[0] + t * (p1[0] - p0[0]);
    const lat = p0[1] + t * (p1[1] - p0[1]);

    sampledPoints.push([lon, lat]);
  }

  // Distribute sampled points to grid edges
  const numCols = columns + 1;
  const numRows = rows + 1;

  const top: Array<[number, number]> = [];
  const right: Array<[number, number]> = [];
  const bottom: Array<[number, number]> = [];
  const left: Array<[number, number]> = [];

  // Top edge: left to right
  for (let i = 0; i < numCols; i++) {
    const idx = i;
    top.push(sampledPoints[idx] || sampledPoints[0]);
  }

  // Right edge: top to bottom
  for (let i = 0; i < numRows; i++) {
    const idx = numCols - 1 + i;
    right.push(sampledPoints[idx] || sampledPoints[0]);
  }

  // Bottom edge: right to left
  for (let i = 0; i < numCols; i++) {
    const idx = numCols - 1 + numRows - 1 + i;
    bottom.push(sampledPoints[idx] || sampledPoints[0]);
  }
  bottom.reverse();

  // Left edge: bottom to top
  for (let i = 0; i < numRows; i++) {
    const idx = 2 * numCols + numRows - 3 + i;
    left.push(sampledPoints[idx % sampledPoints.length] || sampledPoints[0]);
  }
  left.reverse();

  return { top, right, bottom, left };
}

/**
 * Create a grid with the specified boundary using transfinite interpolation
 * This creates interior points that smoothly interpolate between boundaries
 */
function createGridWithBoundary(
  boundary: {
    top: Array<[number, number]>;
    right: Array<[number, number]>;
    bottom: Array<[number, number]>;
    left: Array<[number, number]>;
  },
  rows: number,
  columns: number,
): Array<[number, number]> {
  const gridPoints: Array<[number, number]> = [];
  const numRows = rows + 1;
  const numCols = columns + 1;

  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      // Use transfinite interpolation (Coons patch)
      const u = col / columns; // Horizontal parameter (0 to 1)
      const v = row / rows;    // Vertical parameter (0 to 1)

      // Boundary points
      const top = boundary.top[col] || boundary.top[0];
      const bottom = boundary.bottom[col] || boundary.bottom[0];
      const left = boundary.left[row] || boundary.left[0];
      const right = boundary.right[row] || boundary.right[0];

      // Corner points
      const topLeft = boundary.top[0];
      const topRight = boundary.top[boundary.top.length - 1];
      const bottomLeft = boundary.bottom[0];
      const bottomRight = boundary.bottom[boundary.bottom.length - 1];

      // Transfinite interpolation (Coons patch formula)
      const lon =
        (1 - v) * top[0] + v * bottom[0] +
        (1 - u) * left[0] + u * right[0] -
        ((1 - u) * (1 - v) * topLeft[0] +
         u * (1 - v) * topRight[0] +
         u * v * bottomRight[0] +
         (1 - u) * v * bottomLeft[0]);

      const lat =
        (1 - v) * top[1] + v * bottom[1] +
        (1 - u) * left[1] + u * right[1] -
        ((1 - u) * (1 - v) * topLeft[1] +
         u * (1 - v) * topRight[1] +
         u * v * bottomRight[1] +
         (1 - u) * v * bottomLeft[1]);

      gridPoints.push([lon, lat]);
    }
  }

  return gridPoints;
}

/**
 * Generate quad faces from a grid of points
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
      const topLeft = row * numCols + col;
      const topRight = topLeft + 1;
      const bottomLeft = (row + 1) * numCols + col;
      const bottomRight = bottomLeft + 1;

      const faceNumber = row * columns + col + 1;
      const face: MeshFace = {
        id: `face-${row}-${col}`,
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
