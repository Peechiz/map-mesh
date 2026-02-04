'use client';

import { Broadcast } from '@accelint/bus';
import { CompositeLayer } from '@deck.gl/core';
import { PolygonLayer, TextLayer } from '@deck.gl/layers';
import type { Layer, PickingInfo, Color } from '@deck.gl/core';
import type { UniqueId } from '@accelint/core';
import type { MeshShape, MeshFace, FaceId, MeshId } from '@/lib/mesh/types';
import { INACTIVE_FACE_COLOR } from '@/lib/mesh/types';
import { MeshEvents } from '@/lib/mesh/events';
import type { MeshEvent } from '@/lib/mesh/events';
import { getFacePolygon } from '@/lib/mesh/mesh-utils';

/**
 * Props for MeshDisplayLayer
 */
export type MeshDisplayLayerProps = {
  /** Layer ID */
  id: string;
  /** Map instance ID for event isolation */
  mapId: UniqueId;
  /** Array of mesh shapes to render */
  data: MeshShape[];
  /** Selected face ID */
  selectedFaceId?: FaceId;
  /** Whether faces are pickable */
  pickable?: boolean;
  /** Whether to show face outlines */
  showOutlines?: boolean;
  /** Opacity for all faces (0-1) */
  opacity?: number;
};

/**
 * State for MeshDisplayLayer
 */
type MeshDisplayLayerState = {
  /** Index of currently hovered face */
  hoverIndex?: number;
  /** Last hovered face ID for deduplication */
  lastHoveredFaceId?: FaceId | null;
  [key: string]: unknown;
};

/**
 * Face data for rendering
 */
type FaceData = {
  meshId: MeshId;
  faceId: FaceId;
  polygon: Array<[number, number]>;
  color: Color;
  active: boolean;
  label?: string;
  centroid: [number, number];
};

const meshBus = Broadcast.getInstance<MeshEvent>();

/**
 * Calculate the centroid of a polygon
 */
function calculateCentroid(polygon: Array<[number, number]>): [number, number] {
  let sumLon = 0;
  let sumLat = 0;
  const count = polygon.length - 1; // Exclude last point if it's a duplicate of first

  for (let i = 0; i < count; i++) {
    sumLon += polygon[i][0];
    sumLat += polygon[i][1];
  }

  return [sumLon / count, sumLat / count];
}

/**
 * MeshDisplayLayer - Renders mesh faces as polygons
 *
 * Features:
 * - Renders all quad faces from meshes
 * - Handles face selection (click to select)
 * - Hover effects
 * - Inactive face rendering with different color
 * - Event bus integration
 */
export class MeshDisplayLayer extends CompositeLayer<MeshDisplayLayerProps> {
  static layerName = 'MeshDisplayLayer';

  static defaultProps = {
    pickable: true,
    showOutlines: true,
    opacity: 1.0,
  };

  state!: MeshDisplayLayerState;

  /**
   * Cache for face data to avoid recreating on every render
   */
  private faceDataCache?: {
    data: MeshShape[];
    faces: FaceData[];
  };

  /**
   * Override getPickingInfo to handle face selection
   */
  getPickingInfo(params: {
    info: PickingInfo;
    mode?: string;
    sourceLayer?: Layer | null;
  }): PickingInfo {
    const { info, mode, sourceLayer } = params;
    // Handle click events
    if (mode === 'query' && info.object) {
      this.handleFaceClick(info);
    }

    // Handle hover events
    if ((mode === 'hover' || !mode) && sourceLayer?.id === `${this.props.id}-faces`) {
      if (info.index !== undefined && info.index !== this.state?.hoverIndex) {
        this.setState({ hoverIndex: info.index });
      } else if (info.index === undefined && this.state?.hoverIndex !== undefined) {
        this.setState({ hoverIndex: undefined });
      }

      this.handleFaceHover(info);
    }

    return info;
  }

  /**
   * Handle face click
   */
  private handleFaceClick = (info: PickingInfo): void => {
    const { mapId } = this.props;
    const faceData = info.object as FaceData | undefined;

    if (!faceData) return;

    // Emit face selected event
    meshBus.emit(MeshEvents.faceSelected, {
      mapId,
      meshId: faceData.meshId,
      faceId: faceData.faceId,
    });
  };

  /**
   * Handle face hover
   */
  private handleFaceHover = (info: PickingInfo): void => {
    const { mapId } = this.props;
    const faceData = info.object as FaceData | undefined;
    const faceId = faceData?.faceId ?? null;

    // Dedupe hover events
    if (faceId !== this.state?.lastHoveredFaceId) {
      this.setState({ lastHoveredFaceId: faceId });
    }
  };

  /**
   * Convert meshes to face data for rendering
   */
  private getFaceData(): FaceData[] {
    const { data } = this.props;

    // Return cached data if meshes haven't changed
    if (this.faceDataCache?.data === data) {
      return this.faceDataCache.faces;
    }

    const faces: FaceData[] = [];

    for (const mesh of data) {
      for (const face of mesh.feature.properties.faces) {
        const polygon = getFacePolygon(mesh, face.id);
        if (!polygon) continue;

        faces.push({
          meshId: mesh.id,
          faceId: face.id,
          polygon,
          color: face.active ? face.color : INACTIVE_FACE_COLOR,
          active: face.active,
          label: face.label,
          centroid: calculateCentroid(polygon),
        });
      }
    }

    this.faceDataCache = { data, faces };
    return faces;
  }

  /**
   * Render sublayers
   */
  renderLayers(): Layer[] {
    const { selectedFaceId, showOutlines, opacity, pickable } = this.props;
    const faceData = this.getFaceData();

    const layers: Layer[] = [];

    // Main faces layer
    layers.push(
      new PolygonLayer({
        id: `${this.props.id}-faces`,
        data: faceData,
        pickable,
        stroked: showOutlines,
        filled: true,
        getPolygon: (d: FaceData) => d.polygon,
        getFillColor: (d: FaceData) => d.color,
        getLineColor: [50, 50, 50, 200],
        getLineWidth: (d: FaceData) => {
          // Thicker line for selected face
          if (d.faceId === selectedFaceId) return 4;
          // Thicker line on hover
          if (faceData.indexOf(d) === this.state?.hoverIndex) return 3;
          return 1;
        },
        lineWidthUnits: 'pixels',
        opacity,
        updateTriggers: {
          getLineWidth: [selectedFaceId, this.state?.hoverIndex],
          getFillColor: [faceData],
        },
      }),
    );

    // Text labels layer
    const facesWithLabels = faceData.filter(d => d.label);
    if (facesWithLabels.length > 0) {
      layers.push(
        new TextLayer({
          id: `${this.props.id}-labels`,
          data: facesWithLabels,
          getPosition: (d: FaceData) => d.centroid,
          getText: (d: FaceData) => d.label || '',
          getSize: 14,
          getColor: [0, 0, 0, 255],
          getTextAnchor: 'middle',
          getAlignmentBaseline: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 500,
          outlineWidth: 2,
          outlineColor: [255, 255, 255, 255],
          updateTriggers: {
            getText: [faceData],
          },
        }),
      );
    }

    return layers;
  }
}
