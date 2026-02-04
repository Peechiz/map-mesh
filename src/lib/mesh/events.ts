'use client';

import type { UniqueId } from '@accelint/core';
import type { MeshId, FaceId, MeshShape, MeshSubdivisions } from './types';

/**
 * Mesh event types
 */
export const MeshEvents = {
  /** Mesh was created */
  created: 'mesh:created',
  /** Mesh was removed */
  removed: 'mesh:removed',
  /** Mesh subdivisions were updated */
  subdivisionsUpdated: 'mesh:subdivisions-updated',
  /** Face was selected */
  faceSelected: 'mesh:face-selected',
  /** Face was deselected */
  faceDeselected: 'mesh:face-deselected',
  /** Face properties were updated */
  faceUpdated: 'mesh:face-updated',
  /** Grid point was moved */
  pointMoved: 'mesh:point-moved',
} as const;

/**
 * Event payload for mesh created
 */
export type MeshCreatedEvent = {
  type: typeof MeshEvents.created;
  payload: {
    mapId: UniqueId;
    mesh: MeshShape;
  };
};

/**
 * Event payload for mesh removed
 */
export type MeshRemovedEvent = {
  type: typeof MeshEvents.removed;
  payload: {
    mapId: UniqueId;
    meshId: MeshId;
  };
};

/**
 * Event payload for subdivisions updated
 */
export type MeshSubdivisionsUpdatedEvent = {
  type: typeof MeshEvents.subdivisionsUpdated;
  payload: {
    mapId: UniqueId;
    meshId: MeshId;
    subdivisions: MeshSubdivisions;
  };
};

/**
 * Event payload for face selected
 */
export type FaceSelectedEvent = {
  type: typeof MeshEvents.faceSelected;
  payload: {
    mapId: UniqueId;
    meshId: MeshId;
    faceId: FaceId;
  };
};

/**
 * Event payload for face deselected
 */
export type FaceDeselectedEvent = {
  type: typeof MeshEvents.faceDeselected;
  payload: {
    mapId: UniqueId;
  };
};

/**
 * Event payload for face updated
 */
export type FaceUpdatedEvent = {
  type: typeof MeshEvents.faceUpdated;
  payload: {
    mapId: UniqueId;
    meshId: MeshId;
    faceId: FaceId;
  };
};

/**
 * Event payload for point moved
 */
export type PointMovedEvent = {
  type: typeof MeshEvents.pointMoved;
  payload: {
    mapId: UniqueId;
    meshId: MeshId;
    pointIndex: number;
    position: [number, number];
  };
};

/**
 * Union type for all mesh events
 */
export type MeshEvent =
  | MeshCreatedEvent
  | MeshRemovedEvent
  | MeshSubdivisionsUpdatedEvent
  | FaceSelectedEvent
  | FaceDeselectedEvent
  | FaceUpdatedEvent
  | PointMovedEvent;
