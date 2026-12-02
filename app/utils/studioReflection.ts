import type * as Three from 'three'

// Polished metal and glossy plastic are only as good as what they reflect: a small painted studio (dark, with a few bright light panels).
export function createStudioReflection(THREE: typeof Three) {
  const studio = document.createElement('canvas')
  studio.width = 256
  studio.height = 128
  const context = studio.getContext('2d')!
  const sky = context.createLinearGradient(0, 0, 0, 128)
  sky.addColorStop(0, '#8a93a8')
  sky.addColorStop(0.5, '#2a3040')
  sky.addColorStop(1, '#0a0c12')
  context.fillStyle = sky
  context.fillRect(0, 0, 256, 128)
  context.fillStyle = '#ffffff'
  for (const x of [20, 100, 190]) context.fillRect(x, 22, 26, 52)
  const envMap = new THREE.CanvasTexture(studio)
  envMap.mapping = THREE.EquirectangularReflectionMapping
  envMap.colorSpace = THREE.SRGBColorSpace
  return envMap
}
