/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@accelint/map-toolkit',
    '@accelint/design-toolkit',
    '@accelint/core',
    '@accelint/bus',
    '@accelint/math',
    '@deckgl-fiber-renderer/dom',
  ],
}

module.exports = nextConfig
