'use client';

import { type UniqueId } from '@accelint/core';
import { useMeshStore, useSelectedFace } from '@/hooks/mesh-store';
import type { Color } from '@deck.gl/core';

export type FacePropertyEditorProps = {
  mapId: UniqueId;
};

export function FacePropertyEditor({ mapId }: FacePropertyEditorProps) {
  const { state, updateFace, clearFaceSelection } = useMeshStore(mapId);
  const selectedFace = useSelectedFace(mapId);

  if (!selectedFace || !state.selectedFaceMeshId) {
    return null;
  }

  const meshId = state.selectedFaceMeshId;
  const faceId = selectedFace.id;

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hex = e.target.value;
    // Convert hex to RGB
    const r = Number.parseInt(hex.slice(1, 3), 16);
    const g = Number.parseInt(hex.slice(3, 5), 16);
    const b = Number.parseInt(hex.slice(5, 7), 16);
    const color: Color = [r, g, b, selectedFace.color[3] ?? 255];

    updateFace(meshId, faceId, { color });
  };

  const handleOpacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const opacity = Number(e.target.value);
    const color: Color = [
      selectedFace.color[0],
      selectedFace.color[1],
      selectedFace.color[2],
      opacity,
    ];
    updateFace(meshId, faceId, { color });
  };

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFace(meshId, faceId, { label: e.target.value || undefined });
  };

  const handleActiveChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFace(meshId, faceId, { active: e.target.checked });
  };

  // Convert RGB to hex for color input
  const rgbToHex = (r: number, g: number, b: number) => {
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  };

  const colorHex = rgbToHex(
    selectedFace.color[0],
    selectedFace.color[1],
    selectedFace.color[2],
  );

  return (
    <div className="face-property-editor absolute top-4 right-4 w-80 bg-white rounded-lg shadow-lg p-4 z-10">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Face Properties</h2>
        <button
          onClick={clearFaceSelection}
          className="text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Face ID
          </label>
          <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
            {faceId}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Color
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="color"
              value={colorHex}
              onChange={handleColorChange}
              className="w-12 h-12 rounded cursor-pointer"
            />
            <span className="text-sm text-gray-600">{colorHex}</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Opacity: {Math.round(((selectedFace.color[3] ?? 255) / 255) * 100)}%
          </label>
          <input
            type="range"
            min="0"
            max="255"
            value={selectedFace.color[3] ?? 255}
            onChange={handleOpacityChange}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Label
          </label>
          <input
            type="text"
            value={selectedFace.label || ''}
            onChange={handleLabelChange}
            placeholder="Optional label"
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="face-active"
            checked={selectedFace.active}
            onChange={handleActiveChange}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label
            htmlFor="face-active"
            className="ml-2 text-sm font-medium text-gray-700"
          >
            Active
          </label>
        </div>

        {!selectedFace.active && (
          <div className="text-xs text-gray-500 bg-yellow-50 p-2 rounded">
            Inactive faces are rendered with a gray overlay
          </div>
        )}
      </div>
    </div>
  );
}
