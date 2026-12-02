import type * as Three from 'three'

type ThreeModule = typeof Three

// The Condor Cluster had 1,760 PlayStation 3s: one hero console in front, the rest on racks.
export const PS3_COUNT = 1760

// Racks: 3 consoles side by side, 20 shelves high. Rows run along z, fronts face an aisle.
const CONSOLE_WIDTH = 0.46
const CONSOLES_PER_SHELF = 3
const SHELVES = 20
const SHELF_PITCH = 0.18
const SHELF_BASE = 0.12
const RACK_WIDTH = 1.5
const RACK_DEPTH = 0.52
const RACK_HEIGHT = SHELF_BASE + SHELVES * SHELF_PITCH + 0.1
const RACK_SPACING = RACK_WIDTH
const FIRST_SLOT_Z = -2.9
// Console centre from the rack centre towards the front: the back sits 0.03 in front of the back plate (depth of the model is 0.846 of its width).
const CONSOLE_OFFSET = RACK_DEPTH / 2 - 0.03 - CONSOLE_WIDTH * 0.423
const CONSOLES_PER_RACK = CONSOLES_PER_SHELF * SHELVES

// x of the row centre and the way its fronts face (+1 faces +x). Two rows back to back around x = 0 on each side:
// the inner ones face the central aisle (the camera path), the outer ones face the side aisles.
const ROWS: { x: number, face: 1 | -1 }[] = [
  { x: -1.71, face: 1 },
  { x: 1.71, face: -1 },
  { x: -2.27, face: -1 },
  { x: 2.27, face: 1 },
]

const ROOM = { width: 16, front: 10, back: -20, height: 5 }
const TRAY_HEIGHT = 4.5
const HERO = { width: 1.9, standHeight: 0.75 }

// The status light sits on the console's front edge, at the right. Measured on the rack model, in units of its width.
const LED_AT = [0.42, 0.16, 0.423] as const
const LED_SIZE = [0.03, 0.012, 0.01] as const

const COLOR_STEPS_PER_SECOND = 12

export async function buildPs3Room(THREE: ThreeModule): Promise<{ group: Three.Group, update: (seconds: number) => void }> {
  const group = new THREE.Group()

  // The rack console: a low-triangle version of the same model, with the loader's scale and centring baked in: width 1, centred on x and z, bottom at y = 0, front towards +z.
  const unitGeometry = await loadModel(THREE, 'ps3-rack.glb', 1).then((loaded) => {
    const meshes: Three.Mesh[] = []
    loaded.holder.updateMatrixWorld(true)
    loaded.model.traverse((object) => {
      if ((object as Three.Mesh).isMesh) meshes.push(object as Three.Mesh)
    })
    return meshes[0] ? meshes[0].geometry.clone().applyMatrix4(meshes[0].matrixWorld).rotateY(Math.PI) : undefined
  }).catch(() => undefined) ?? new THREE.BoxGeometry(1, 0.284, 0.846).translate(0, 0.142, 0)

  const reflection = createStudioReflection(THREE)
  // Glossy black: the reflection draws the shape, not the colour.
  const consoleMaterial = new THREE.MeshStandardMaterial({ color: '#0c0d11', metalness: 0.2, roughness: 0.22, envMap: reflection, envMapIntensity: 0.9 })

  // Layout first: the count is checked in code, not assumed.
  const rackCount = Math.ceil((PS3_COUNT - 1) / CONSOLES_PER_RACK)
  const slotCount = Math.ceil(rackCount / ROWS.length)
  const consoles = new THREE.InstancedMesh(unitGeometry, consoleMaterial, PS3_COUNT)
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), PS3_COUNT)
  const lightZ = new Float32Array(PS3_COUNT)
  const lightJitter = new Float32Array(PS3_COUNT)

  const ledLocal = new THREE.Matrix4().compose(
    new THREE.Vector3(...LED_AT),
    new THREE.Quaternion(),
    new THREE.Vector3(...LED_SIZE),
  )
  const dummy = new THREE.Object3D()
  const ledMatrix = new THREE.Matrix4()
  let placed = 0
  function place(x: number, y: number, z: number, yaw: number, width: number) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, yaw, 0)
    dummy.scale.setScalar(width)
    dummy.updateMatrix()
    consoles.setMatrixAt(placed, dummy.matrix)
    ledMatrix.multiplyMatrices(dummy.matrix, ledLocal)
    lights.setMatrixAt(placed, ledMatrix)
    lightZ[placed] = z
    // Fixed per console, so neighbours do not blink in perfect step.
    lightJitter[placed] = (Math.sin(placed * 12.9898) * 43758.5453) % 1 * 1.2
    placed++
  }

  // The hero: one larger console on a low stand at the origin, light facing +z.
  const hero = await loadModel(THREE, 'ps3.glb', HERO.width).catch(() => undefined)
  if (hero) {
    hero.model.traverse((object) => {
      for (const material of meshMaterials(object)) {
        if (material instanceof THREE.MeshStandardMaterial) material.envMap = reflection
      }
    })
    // The file has the sockets on the +z side: turn the front to the visitor.
    hero.holder.rotation.y = Math.PI
    hero.holder.position.y = HERO.standHeight
    group.add(hero.holder)
  }
  // Its instance is only a stand-in for when the detailed model fails to load.
  place(0, HERO.standHeight, 0, 0, hero ? 0 : HERO.width)

  // Racks fill slot by slot (nearest the front first), so any gap is at the far end in the dark.
  const rackFrames: { x: number, z: number, face: 1 | -1 }[] = []
  for (let slot = 0; slot < slotCount; slot++) {
    for (const row of ROWS) {
      if (rackFrames.length === rackCount) break
      rackFrames.push({ x: row.x, z: FIRST_SLOT_Z - slot * RACK_SPACING, face: row.face })
    }
  }
  for (const rack of rackFrames) {
    for (let shelf = 0; shelf < SHELVES; shelf++) {
      for (let column = 0; column < CONSOLES_PER_SHELF && placed < PS3_COUNT; column++) {
        const lateral = (column - (CONSOLES_PER_SHELF - 1) / 2) * (CONSOLE_WIDTH + 0.02)
        place(rack.x + rack.face * CONSOLE_OFFSET, SHELF_BASE + shelf * SHELF_PITCH + 0.01, rack.z + lateral, rack.face * Math.PI / 2, CONSOLE_WIDTH)
      }
    }
  }
  if (placed !== PS3_COUNT) throw new Error(`PS3 room placed ${placed} consoles, expected ${PS3_COUNT}`)
  consoles.instanceMatrix.needsUpdate = true
  lights.instanceMatrix.needsUpdate = true
  // Static layout, and the instances spread over a whole room: no per-frame culling work.
  consoles.frustumCulled = false
  lights.frustumCulled = false
  const lightColor = new THREE.Color()
  for (let index = 0; index < PS3_COUNT; index++) lights.setColorAt(index, lightColor.set('#0e4a2c'))
  group.add(consoles, lights)

  // Rack frames: posts, shelves and a dark back plate as one instanced box mesh.
  const parts: { x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string }[] = []
  const post = 0.05
  for (const rack of rackFrames) {
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        parts.push({ x: rack.x + dx * (RACK_DEPTH / 2 - post / 2), y: RACK_HEIGHT / 2, z: rack.z + dz * (RACK_WIDTH / 2 - post / 2), sx: post, sy: RACK_HEIGHT, sz: post, color: '#2b313d' })
      }
    }
    for (let shelf = 0; shelf < SHELVES; shelf++) {
      parts.push({ x: rack.x, y: SHELF_BASE + shelf * SHELF_PITCH, z: rack.z, sx: RACK_DEPTH - 0.04, sy: 0.016, sz: RACK_WIDTH - 0.08, color: '#1f242e' })
    }
    parts.push({ x: rack.x - rack.face * (RACK_DEPTH / 2 - 0.01), y: RACK_HEIGHT / 2, z: rack.z, sx: 0.02, sy: RACK_HEIGHT - 0.1, sz: RACK_WIDTH - 0.1, color: '#12141a' })
  }
  // Closed panels on the row ends that face the camera.
  for (const row of ROWS) {
    parts.push({ x: row.x, y: RACK_HEIGHT / 2, z: FIRST_SLOT_Z + RACK_WIDTH / 2 + 0.02, sx: RACK_DEPTH + 0.02, sy: RACK_HEIGHT + 0.04, sz: 0.04, color: '#262c38' })
  }
  const frames = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.35, roughness: 0.5 }), parts.length)
  parts.forEach((part, index) => {
    dummy.position.set(part.x, part.y, part.z)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(part.sx, part.sy, part.sz)
    dummy.updateMatrix()
    frames.setMatrixAt(index, dummy.matrix)
    frames.setColorAt(index, lightColor.set(part.color))
  })
  frames.frustumCulled = false
  group.add(frames)

  // Hero stand and its glowing edge.
  const steel = new THREE.MeshStandardMaterial({ color: '#59616f', metalness: 0.4, roughness: 0.45 })
  const stand = new THREE.Mesh(new THREE.BoxGeometry(HERO.width + 0.3, HERO.standHeight, 1.6), steel)
  stand.position.set(0, HERO.standHeight / 2, 0)
  const standGlow = new THREE.Mesh(new THREE.BoxGeometry(HERO.width + 0.32, 0.03, 1.62), new THREE.MeshBasicMaterial({ color: '#ffb870', toneMapped: false }))
  standGlow.position.set(0, HERO.standHeight - 0.02, 0)
  group.add(stand, standGlow)

  // Room shell: floor with tiles, walls, ceiling. The front wall is at z = 10, behind the camera.
  const length = ROOM.front - ROOM.back
  const centerZ = (ROOM.front + ROOM.back) / 2
  const floorMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, map: createTileTexture(THREE, ROOM.width / 2, length / 2) })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, length), floorMaterial)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = centerZ
  const wallMaterial = new THREE.MeshStandardMaterial({ color: '#3a4252', roughness: 0.9 })
  const ceilingMaterial = new THREE.MeshStandardMaterial({ color: '#2b313d', roughness: 0.95 })
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, length), ceilingMaterial)
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(0, ROOM.height, centerZ)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.height), wallMaterial)
  back.position.set(0, ROOM.height / 2, ROOM.back)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.height), wallMaterial)
  front.rotation.y = Math.PI
  front.position.set(0, ROOM.height / 2, ROOM.front)
  const left = new THREE.Mesh(new THREE.PlaneGeometry(length, ROOM.height), wallMaterial)
  left.rotation.y = Math.PI / 2
  left.position.set(-ROOM.width / 2, ROOM.height / 2, centerZ)
  const right = new THREE.Mesh(new THREE.PlaneGeometry(length, ROOM.height), wallMaterial)
  right.rotation.y = -Math.PI / 2
  right.position.set(ROOM.width / 2, ROOM.height / 2, centerZ)
  group.add(floor, ceiling, back, front, left, right)

  // Light strips above the three aisles (glowing boxes, not lights).
  const stripMaterial = new THREE.MeshBasicMaterial({ color: '#dbe8ff', toneMapped: false })
  for (const x of [-3.9, 0, 3.9]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 28), stripMaterial)
    strip.position.set(x, ROOM.height - 0.03, centerZ - 1)
    group.add(strip)
  }

  // Cable trays over the two row pairs, and network cables from every rack up into them.
  const rowsEndZ = FIRST_SLOT_Z - (slotCount - 1) * RACK_SPACING - RACK_WIDTH / 2
  const rowsStartZ = FIRST_SLOT_Z + RACK_WIDTH / 2
  const trayMaterial = new THREE.MeshStandardMaterial({ color: '#3a4250', metalness: 0.4, roughness: 0.5 })
  for (const x of [-1.99, 1.99]) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, rowsStartZ - rowsEndZ), trayMaterial)
    tray.position.set(x, TRAY_HEIGHT, (rowsStartZ + rowsEndZ) / 2)
    group.add(tray)
  }
  const cableLength = TRAY_HEIGHT - RACK_HEIGHT
  const cables = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, cableLength, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }), rackFrames.length * 2)
  const cableColors = ['#2f7bff', '#ffb020', '#18c9a0', '#ff4f7a']
  rackFrames.forEach((rack, index) => {
    for (const side of [0, 1]) {
      dummy.position.set(rack.x, RACK_HEIGHT + cableLength / 2, rack.z + (side ? 0.3 : -0.3))
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      cables.setMatrixAt(index * 2 + side, dummy.matrix)
      cables.setColorAt(index * 2 + side, lightColor.set(cableColors[(index * 2 + side) % cableColors.length]!))
    }
  })
  cables.frustumCulled = false
  group.add(cables)

  // Six lights, no shadows: a soft fill, four cool lights over the aisles and one warm one for the hero.
  group.add(new THREE.HemisphereLight('#8fa6d6', '#262c3a', 2.2))
  for (const [x, z] of [[0, -3], [0, -9], [0, -15], [3.9, -6]] as const) {
    const aisleLight = new THREE.PointLight('#9fc0ff', 24, 16)
    aisleLight.position.set(x, 4.2, z)
    group.add(aisleLight)
  }
  const heroLight = new THREE.PointLight('#ffd9b0', 24, 8)
  heroLight.position.set(0.6, 2.2, 3)
  group.add(heroLight)

  // Status lights: slow waves travelling down the aisle, as if work is being handed out. About 12 colour updates a second,
  // not 60, and nothing faster than a gentle swell. Reduced motion: all steady.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const idle = new THREE.Color('#0e4a2c')
  const busy = new THREE.Color('#5dffa0')
  const colors = lights.instanceColor!.array as Float32Array
  let lastStep = -1
  function update(seconds: number) {
    const step = Math.floor(seconds * COLOR_STEPS_PER_SECOND)
    if (step === lastStep) return
    lastStep = step
    const still = reducedMotion.matches
    for (let index = 0; index < PS3_COUNT; index++) {
      const wave = still ? 0.6 : 0.5 + 0.5 * Math.sin(2 * Math.PI * (seconds * 0.2 - lightZ[index]! * 0.12) + lightJitter[index]!)
      const level = 0.25 + 0.75 * wave * wave
      colors[index * 3] = idle.r + (busy.r - idle.r) * level
      colors[index * 3 + 1] = idle.g + (busy.g - idle.g) * level
      colors[index * 3 + 2] = idle.b + (busy.b - idle.b) * level
    }
    lights.instanceColor!.needsUpdate = true
  }
  update(0)

  return { group, update }
}

// Raised floor tiles: a dark square with a lighter edge, repeated.
function createTileTexture(THREE: ThreeModule, repeatX: number, repeatY: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  context.fillStyle = '#20242c'
  context.fillRect(0, 0, 128, 128)
  context.strokeStyle = '#151920'
  context.lineWidth = 3
  context.strokeRect(2, 2, 124, 124)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(repeatX, repeatY)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
