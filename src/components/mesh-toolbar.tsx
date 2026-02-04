'use client';

import { type UniqueId } from '@accelint/core';
import { useMeshStore, useMeshes } from '@/hooks/mesh-store';
import type { MeshId } from '@/lib/mesh/types';

export type MeshToolbarProps = {
  mapId: UniqueId;
  onCreateMesh: () => void;
};

export function MeshToolbar({ mapId, onCreateMesh }: MeshToolbarProps) {
  const { state, setSubdivisions, selectMesh, removeMesh } = useMeshStore(mapId);
  const meshes = useMeshes(mapId);

  const selectedMesh = state.selectedMeshId
    ? state.meshes.get(state.selectedMeshId)
    : undefined;

  return (
    <div className="mesh-toolbar absolute top-4 left-4 w-80 bg-white rounded-lg shadow-lg p-4 z-10">
      <h2 className="text-lg font-semibold mb-4">Mesh Tool</h2>

      <button
        onClick={onCreateMesh}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded mb-4"
      >
        Create Mesh
      </button>

      {meshes.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium mb-2">Meshes ({meshes.length})</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {meshes.map((mesh) => (
              <div
                key={mesh.id}
                className={`p-2 rounded cursor-pointer flex justify-between items-center ${
                  state.selectedMeshId === mesh.id
                    ? 'bg-blue-100 border border-blue-300'
                    : 'bg-gray-50 hover:bg-gray-100'
                }`}
                onClick={() => selectMesh(mesh.id)}
              >
                <span className="text-sm truncate">{mesh.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeMesh(mesh.id);
                  }}
                  className="text-red-600 hover:text-red-800 text-xs px-2 py-1"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedMesh && (
        <div className="border-t pt-4">
          <h3 className="text-sm font-medium mb-3">Subdivisions</h3>

          <div className="mb-3">
            <label className="block text-xs text-gray-600 mb-1">
              Rows: {selectedMesh.feature.properties.subdivisions.rows}
            </label>
            <input
              type="range"
              min="2"
              max="10"
              value={selectedMesh.feature.properties.subdivisions.rows}
              onChange={(e) => {
                setSubdivisions(selectedMesh.id, {
                  ...selectedMesh.feature.properties.subdivisions,
                  rows: Number(e.target.value),
                });
              }}
              className="w-full"
            />
          </div>

          <div className="mb-3">
            <label className="block text-xs text-gray-600 mb-1">
              Columns: {selectedMesh.feature.properties.subdivisions.columns}
            </label>
            <input
              type="range"
              min="2"
              max="10"
              value={selectedMesh.feature.properties.subdivisions.columns}
              onChange={(e) => {
                setSubdivisions(selectedMesh.id, {
                  ...selectedMesh.feature.properties.subdivisions,
                  columns: Number(e.target.value),
                });
              }}
              className="w-full"
            />
          </div>

          <div className="text-xs text-gray-500">
            Total faces:{' '}
            {selectedMesh.feature.properties.subdivisions.rows *
              selectedMesh.feature.properties.subdivisions.columns}
          </div>
        </div>
      )}
    </div>
  );
}
