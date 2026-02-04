'use client';

import { uuid } from '@accelint/core';
import { BaseMap } from '@accelint/map-toolkit/deckgl/base-map';
import '@accelint/map-toolkit/deckgl/shapes/draw-shape-layer/fiber';
import { DrawShapeLayer } from '@accelint/map-toolkit/deckgl/shapes/draw-shape-layer';
import { useDrawShape } from '@accelint/map-toolkit/deckgl/shapes/draw-shape-layer/use-draw-shape';
import { ShapeFeatureType } from '@accelint/map-toolkit/deckgl/shapes/shared/types';
import { useCallback, useMemo, useRef } from 'react';
import { MeshToolbar } from '@/components/mesh-toolbar';
import { FacePropertyEditor } from '@/components/face-property-editor';
import '@/components/mesh-layer/fiber';
import { useMeshStore, useMeshes } from '@/hooks/mesh-store';
import type { Shape } from '@accelint/map-toolkit/deckgl/shapes/shared/types';

// Stable initial view state
const INITIAL_VIEW_STATE = {
  longitude: -122.4,
  latitude: 37.8,
  zoom: 12,
};

export default function MapPage() {
  // Stable map ID using ref to survive hot reloads
  const mapIdRef = useRef(uuid());
  const MAP_ID = mapIdRef.current;
  const { addMesh, clearFaceSelection, state } = useMeshStore(MAP_ID);
  const meshes = useMeshes(MAP_ID);

  const handleShapeCreate = useCallback(
    (shape: Shape) => {
      if (shape.feature.geometry.type === 'Polygon') {
        const coords = shape.feature.geometry.coordinates[0];
        // Remove last point if it duplicates the first (closing point)
        const polygon: Array<[number, number]> =
          coords.length > 0 &&
          coords[0][0] === coords[coords.length - 1][0] &&
          coords[0][1] === coords[coords.length - 1][1]
            ? (coords.slice(0, -1) as Array<[number, number]>)
            : (coords as Array<[number, number]>);

        const meshName = `Mesh ${meshes.length + 1}`;
        addMesh(polygon, meshName);
      }
    },
    [meshes.length, addMesh]
  );

  const { draw, cancel, isDrawing } = useDrawShape(MAP_ID, {
    onCreate: handleShapeCreate,
  });

  const handleCreateMesh = useCallback(() => {
    draw(ShapeFeatureType.Polygon);
  }, [draw]);

  // Map click handler to clear face selection when clicking on empty space
  const handleMapClick = useCallback(
    (info: any) => {
      if (info.index === -1 && state.selectedFaceId) {
        clearFaceSelection();
      }
    },
    [state.selectedFaceId, clearFaceSelection],
  );

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden">
      <BaseMap
        id={MAP_ID}
        initialViewState={INITIAL_VIEW_STATE}
        onClick={handleMapClick}
        className="absolute inset-0 w-full h-full"
      >
        <DrawShapeLayer id="draw-layer" mapId={MAP_ID} />
        <meshDisplayLayer
          id="mesh-layer"
          mapId={MAP_ID}
          data={meshes}
          selectedFaceId={state.selectedFaceId}
          pickable={true}
          showOutlines={true}
        />
      </BaseMap>

      <MeshToolbar mapId={MAP_ID} onCreateMesh={handleCreateMesh} />
      <FacePropertyEditor mapId={MAP_ID} />

      {isDrawing && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white px-6 py-3 rounded-lg shadow-lg z-10">
          <p className="text-sm font-medium text-gray-700">
            Click to add points • Double-click to finish
          </p>
          <button
            onClick={cancel}
            className="mt-2 w-full text-sm text-red-600 hover:text-red-800"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
