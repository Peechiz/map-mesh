'use client';

import { Broadcast } from '@accelint/bus';
import { createMapStore } from '@accelint/map-toolkit/shared/create-map-store';
import type { UniqueId } from '@accelint/core';
import type { Color } from '@deck.gl/core';
import type {
  MeshShape,
  MeshId,
  FaceId,
  MeshSubdivisions,
  MeshFace,
} from '@/lib/mesh/types';
import {
  createMeshFromPolygon,
  updateMeshSubdivisions,
  updateFaceProperties,
  findFaceById,
} from '@/lib/mesh/mesh-utils';
import { MeshEvents } from '@/lib/mesh/events';
import type { MeshEvent } from '@/lib/mesh/events';

/**
 * State shape for mesh management
 */
type MeshState = {
  /** All meshes by ID */
  meshes: Map<MeshId, MeshShape>;
  /** Currently selected mesh ID */
  selectedMeshId: MeshId | undefined;
  /** Currently selected face ID */
  selectedFaceId: FaceId | undefined;
  /** Mesh ID that owns the selected face */
  selectedFaceMeshId: MeshId | undefined;
};

/**
 * Actions for mesh management
 */
type MeshActions = {
  /** Add a new mesh from a polygon */
  addMesh: (polygon: Array<[number, number]>, name: string) => MeshShape;
  /** Remove a mesh by ID */
  removeMesh: (meshId: MeshId) => void;
  /** Update mesh subdivisions */
  setSubdivisions: (meshId: MeshId, subdivisions: MeshSubdivisions) => void;
  /** Select a mesh */
  selectMesh: (meshId: MeshId | undefined) => void;
  /** Select a face */
  selectFace: (meshId: MeshId, faceId: FaceId) => void;
  /** Clear face selection */
  clearFaceSelection: () => void;
  /** Update face properties */
  updateFace: (
    meshId: MeshId,
    faceId: FaceId,
    updates: Partial<Omit<MeshFace, 'id' | 'pointIndices'>>,
  ) => void;
  /** Get a mesh by ID */
  getMesh: (meshId: MeshId) => MeshShape | undefined;
  /** Get selected face */
  getSelectedFace: () => MeshFace | undefined;
};

const meshBus = Broadcast.getInstance<MeshEvent>();

/**
 * Mesh store for managing mesh state across map instances
 */
export const meshStore = createMapStore<MeshState, MeshActions>({
  defaultState: {
    meshes: new Map(),
    selectedMeshId: undefined,
    selectedFaceId: undefined,
    selectedFaceMeshId: undefined,
  },

  actions: (mapId, { get, set }) => ({
    addMesh: (polygon: Array<[number, number]>, name: string) => {
      const mesh = createMeshFromPolygon(polygon, name);
      const newMeshes = new Map(get().meshes);
      newMeshes.set(mesh.id, mesh);
      set({ meshes: newMeshes, selectedMeshId: mesh.id });

      meshBus.emit(MeshEvents.created, { mapId, mesh });
      return mesh;
    },

    removeMesh: (meshId: MeshId) => {
      const newMeshes = new Map(get().meshes);
      newMeshes.delete(meshId);

      const updates: Partial<MeshState> = { meshes: newMeshes };

      if (get().selectedMeshId === meshId) {
        updates.selectedMeshId = undefined;
      }
      if (get().selectedFaceMeshId === meshId) {
        updates.selectedFaceId = undefined;
        updates.selectedFaceMeshId = undefined;
      }

      set(updates);
      meshBus.emit(MeshEvents.removed, { mapId, meshId });
    },

    setSubdivisions: (meshId: MeshId, subdivisions: MeshSubdivisions) => {
      const mesh = get().meshes.get(meshId);
      if (!mesh) return;

      const updatedMesh = updateMeshSubdivisions(mesh, subdivisions);
      const newMeshes = new Map(get().meshes);
      newMeshes.set(meshId, updatedMesh);

      set({ meshes: newMeshes });
      meshBus.emit(MeshEvents.subdivisionsUpdated, {
        mapId,
        meshId,
        subdivisions,
      });
    },

    selectMesh: (meshId: MeshId | undefined) => {
      set({ selectedMeshId: meshId });
    },

    selectFace: (meshId: MeshId, faceId: FaceId) => {
      set({
        selectedFaceId: faceId,
        selectedFaceMeshId: meshId,
        selectedMeshId: meshId,
      });
      meshBus.emit(MeshEvents.faceSelected, { mapId, meshId, faceId });
    },

    clearFaceSelection: () => {
      set({
        selectedFaceId: undefined,
        selectedFaceMeshId: undefined,
      });
      meshBus.emit(MeshEvents.faceDeselected, { mapId });
    },

    updateFace: (
      meshId: MeshId,
      faceId: FaceId,
      updates: Partial<Omit<MeshFace, 'id' | 'pointIndices'>>,
    ) => {
      const mesh = get().meshes.get(meshId);
      if (!mesh) return;

      const updatedMesh = updateFaceProperties(mesh, faceId, updates);
      const newMeshes = new Map(get().meshes);
      newMeshes.set(meshId, updatedMesh);

      set({ meshes: newMeshes });
      meshBus.emit(MeshEvents.faceUpdated, { mapId, meshId, faceId });
    },

    getMesh: (meshId: MeshId) => {
      return get().meshes.get(meshId);
    },

    getSelectedFace: () => {
      const { selectedFaceId, selectedFaceMeshId, meshes } = get();
      if (!selectedFaceId || !selectedFaceMeshId) return undefined;

      const mesh = meshes.get(selectedFaceMeshId);
      if (!mesh) return undefined;

      return findFaceById(mesh, selectedFaceId);
    },
  }),

  bus: (mapId, { get, set }) => {
    // Listen for face selection events
    const unsubFaceSelected = meshBus.on(
      MeshEvents.faceSelected,
      (event) => {
        if (event.payload.mapId !== mapId) return;

        const { meshId, faceId } = event.payload;
        if (
          get().selectedFaceId !== faceId ||
          get().selectedFaceMeshId !== meshId
        ) {
          set({
            selectedFaceId: faceId,
            selectedFaceMeshId: meshId,
            selectedMeshId: meshId,
          });
        }
      },
    );

    // Listen for face deselection events
    const unsubFaceDeselected = meshBus.on(
      MeshEvents.faceDeselected,
      (event) => {
        if (event.payload.mapId !== mapId) return;

        if (get().selectedFaceId !== undefined) {
          set({
            selectedFaceId: undefined,
            selectedFaceMeshId: undefined,
          });
        }
      },
    );

    return () => {
      unsubFaceSelected();
      unsubFaceDeselected();
    };
  },
});

/**
 * Hook for mesh management - primary API
 */
export function useMeshStore(mapId: UniqueId) {
  return meshStore.use(mapId);
}

/**
 * Hook for selected face
 */
export function useSelectedFace(mapId: UniqueId) {
  return meshStore.useSelector(mapId, (s) => {
    if (!s.selectedFaceId || !s.selectedFaceMeshId) return undefined;

    const mesh = s.meshes.get(s.selectedFaceMeshId);
    if (!mesh) return undefined;

    return findFaceById(mesh, s.selectedFaceId);
  });
}

/**
 * Hook for all meshes as array
 */
export function useMeshes(mapId: UniqueId) {
  return meshStore.useSelector(mapId, (s) => Array.from(s.meshes.values()));
}
