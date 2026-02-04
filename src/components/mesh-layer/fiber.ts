'use client';

import { extend } from '@deckgl-fiber-renderer/dom';
import { MeshDisplayLayer } from './mesh-display-layer';
import type { MeshDisplayLayerProps } from './mesh-display-layer';

extend({ MeshDisplayLayer });

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        meshDisplayLayer: MeshDisplayLayerProps;
      }
    }
  }
}
