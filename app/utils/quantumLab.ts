import type * as Three from 'three'

type ThreeModule = typeof Three

// The round plates, top to bottom. Each one is colder than the one above; the chip hangs under the last.
const PLATES = [
  { y: 3.45, radius: 1.0 },
  { y: 2.7, radius: 0.78 },
  { y: 1.95, radius: 0.74 },
  { y: 1.2, radius: 0.7 },
]
const WIRES = 20
const PULSES_PER_WIRE = 2
const CHIP_Y = 0.66

export interface QuantumLab {
  group: Three.Group
  // On: signals run down the wires and the chip glows.
  setRunning: (isRunning: boolean) => void
  update: (seconds: number) => void
}

// A superconducting quantum computer without its outer shell, built in code: a golden cooling tower hanging in a frame.
// Brand-free on purpose, shaped after the common design (plates, rods, looped signal wires, chip at the bottom).
export function buildQuantumLab(THREE: ThreeModule): QuantumLab {
  const group = new THREE.Group()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  // Polished metal is only as good as what it reflects: a small painted studio (dark, with a few bright light panels).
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

  const gold = new THREE.MeshStandardMaterial({ color: '#e0a860', metalness: 1, roughness: 0.28, envMap, envMapIntensity: 1.1 })
  const copper = new THREE.MeshStandardMaterial({ color: '#c97a4a', metalness: 1, roughness: 0.35, envMap })
  const steel = new THREE.MeshStandardMaterial({ color: '#c8ced8', metalness: 1, roughness: 0.22, envMap })
  const frameMetal = new THREE.MeshStandardMaterial({ color: '#2a303c', metalness: 0.5, roughness: 0.5, envMap, envMapIntensity: 0.4 })

  function add(geometry: Three.BufferGeometry, material: Three.Material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  function cylinder(radius: number, height: number, material: Three.Material, x: number, y: number, z: number, segments = 16) {
    return add(new THREE.CylinderGeometry(radius, radius, height, segments), material, x, y, z)
  }

  for (const { y, radius } of PLATES) {
    cylinder(radius, 0.05, gold, 0, y, 0, 72)
    cylinder(radius * 0.93, 0.1, gold, 0, y, 0, 72)
    // Bolts around the rim.
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2
      cylinder(0.014, 0.075, steel, Math.cos(angle) * radius * 0.965, y, Math.sin(angle) * radius * 0.965, 6)
    }
  }

  // Between two plates: steel rods and a central cooling column with bellows.
  for (let level = 0; level < PLATES.length - 1; level++) {
    const top = PLATES[level]!
    const bottom = PLATES[level + 1]!
    const height = top.y - bottom.y
    const middle = (top.y + bottom.y) / 2
    for (let i = 0; i < 6; i++) {
      const angle = ((i + level * 0.5) / 6) * Math.PI * 2
      cylinder(0.024, height, steel, Math.cos(angle) * bottom.radius * 0.82, middle, Math.sin(angle) * bottom.radius * 0.82, 12)
    }
    cylinder(0.16, height * 0.42, copper, 0, bottom.y + height * 0.21, 0, 32)
    cylinder(0.09, height, steel, 0, middle, 0, 24)
    for (let i = 0; i < 6; i++) {
      add(new THREE.TorusGeometry(0.1, 0.018, 8, 28).rotateX(Math.PI / 2), steel, 0, bottom.y + height * 0.5 + i * 0.045, 0)
    }
  }

  // Signal wires, straight down with one loop per level: the loop gives the metal room to shrink in the cold.
  const wirePaths: Three.CatmullRomCurve3[] = []
  for (let wire = 0; wire < WIRES; wire++) {
    const angle = (wire / WIRES) * Math.PI * 2
    const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
    const sideways = new THREE.Vector3(-outward.z, 0, outward.x)
    const points: Three.Vector3[] = []
    const ring = wire % 2 ? 0.46 : 0.36
    for (let level = 0; level < PLATES.length - 1; level++) {
      const top = PLATES[level]!.y
      const middle = (top + PLATES[level + 1]!.y) / 2 + (wire % 2 ? 0.06 : -0.06)
      points.push(outward.clone().multiplyScalar(ring).setY(top))
      for (let i = 0; i <= 12; i++) {
        const turn = (i / 12) * Math.PI * 2
        points.push(outward.clone().multiplyScalar(ring + (i / 12) * 0.02)
          .addScaledVector(sideways, 0.065 * (1 - Math.cos(turn)))
          .setY(middle - 0.065 * Math.sin(turn)))
      }
    }
    points.push(outward.clone().multiplyScalar(ring).setY(PLATES.at(-1)!.y))
    points.push(outward.clone().multiplyScalar(ring * 0.75).setY(0.95))
    points.push(outward.clone().multiplyScalar(0.15).setY(CHIP_Y + 0.14))
    const path = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    wirePaths.push(path)
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 180, 0.008, 5), wire % 3 ? steel : copper))
  }

  // The chip in its holder, right at the bottom.
  cylinder(0.05, 0.4, copper, 0, 0.98, 0)
  add(new THREE.BoxGeometry(0.42, 0.42, 0.1), gold, 0, CHIP_Y, 0)
  const chipMaterial = new THREE.MeshStandardMaterial({ color: '#141a2c', metalness: 0.3, roughness: 0.3, emissive: '#5ad7ff', emissiveIntensity: 0 })
  for (const side of [1, -1]) {
    add(new THREE.BoxGeometry(0.28, 0.28, 0.01), chipMaterial, 0, CHIP_Y, side * 0.054)
    for (let i = 0; i < 9; i++) {
      add(new THREE.BoxGeometry(0.045, 0.045, 0.012), copper, (i % 3 - 1) * 0.085, CHIP_Y + (Math.floor(i / 3) - 1) * 0.085, side * 0.06)
    }
  }
  const chipLight = new THREE.PointLight('#5ad7ff', 0, 4)
  chipLight.position.set(0, CHIP_Y, 0.5)
  group.add(chipLight)

  // The frame it hangs in, and a dark floor with a faint ring of light.
  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.1, 1.1]) add(new THREE.BoxGeometry(0.12, 4.3, 0.12), frameMetal, x, 2.15, z)
    add(new THREE.BoxGeometry(0.12, 0.12, 2.32), frameMetal, x, 4.24, 0)
  }
  for (const z of [-1.1, 0, 1.1]) add(new THREE.BoxGeometry(3.12, 0.12, 0.12), frameMetal, 0, 4.24, z)
  for (const x of [-0.5, 0.5]) cylinder(0.04, 0.8, steel, x, 3.85, 0)
  add(new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#11151e', roughness: 0.55, metalness: 0.2 }))
  add(new THREE.RingGeometry(1.02, 1.05, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2d7fa0' }), 0, 0.005, 0)

  group.add(new THREE.HemisphereLight('#a9bce8', '#141a26', 0.8))
  const key = new THREE.PointLight('#ffe0b8', 40, 14)
  key.position.set(2.6, 3.6, 3.4)
  const rim = new THREE.PointLight('#6fa8ff', 45, 14)
  rim.position.set(-3, 2.4, -2.6)
  group.add(key, rim)

  // Light pulses travelling down the wires to the chip.
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: '#8fe6ff', toneMapped: false }), WIRES * PULSES_PER_WIRE)
  pulses.frustumCulled = false
  pulses.visible = false
  group.add(pulses)

  let running = false
  function setRunning(isRunning: boolean) {
    running = isRunning
    pulses.visible = isRunning && !reducedMotion.matches
  }

  const matrix = new THREE.Matrix4()
  const point = new THREE.Vector3()
  function update(seconds: number) {
    // Ease the glow in and out; reduced motion switches it at once.
    const glow = chipMaterial.emissiveIntensity
    chipMaterial.emissiveIntensity = glow + ((running ? 1.4 : 0) - glow) * (reducedMotion.matches ? 1 : 0.06)
    chipLight.intensity = chipMaterial.emissiveIntensity * 3
    if (!pulses.visible) return
    for (let index = 0; index < pulses.count; index++) {
      const wire = index % WIRES
      // 0.618: spreads the starting points, so the wires never pulse in step.
      const progress = (seconds * 0.22 + wire * 0.618 + Math.floor(index / WIRES) / PULSES_PER_WIRE) % 1
      wirePaths[wire]!.getPoint(progress, point)
      pulses.setMatrixAt(index, matrix.makeTranslation(point))
    }
    pulses.instanceMatrix.needsUpdate = true
  }

  return { group, setRunning, update }
}
