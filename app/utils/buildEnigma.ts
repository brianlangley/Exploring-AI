import type * as Three from 'three'

type ThreeModule = typeof Three

export interface EnigmaModel {
  group: Three.Group
  // Lights one lamp (A to Z) and puts out the others; null puts out all.
  setLamp: (letter: string | null) => void
  // Writes the typed letters on the paper in the lid, with the coded letters below them in red.
  setPaper: (typed: string, coded: string) => void
  dispose: () => void
}

// The real keyboard layout, 9 + 8 + 9 keys.
const ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML']
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

const CASE_W = 2.2
const CASE_D = 1.5
const CASE_H = 0.62
const PLATE_Y = 0.5
const KEY_SPACING = 0.2
// Two pairs of lines fit on the paper; after that a fresh sheet starts.
const PAPER_COLUMNS = 12
const PAPER_LETTERS = PAPER_COLUMNS * 2

// One position per letter, rows centred on x = 0.
function layout(rowZ: number[], spacing: number) {
  const spots: { x: number, z: number }[] = []
  ROWS.forEach((row, r) => {
    for (let i = 0; i < row.length; i++) {
      spots[ALPHABET.indexOf(row[i]!)] = { x: (i - (row.length - 1) / 2) * spacing, z: rowZ[r]! }
    }
  })
  return spots
}

// Same pseudo random numbers every time, so the wood looks the same on every build.
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

// Open wooden Enigma I, built in code: a case with a lid leaning back, black top plate, three rotors
// poking through a slot, a lampboard and keyboard in the real layout, and a plugboard with cables at the front.
// The station fade-in changes opacity on every material it finds, so the lamps glow through colour
// and emissive only. Nothing here reads opacity.
export function buildEnigma(THREE: ThreeModule): EnigmaModel {
  const group = new THREE.Group()
  const geometries: Three.BufferGeometry[] = []
  const materials: Three.Material[] = []
  const textures: Three.Texture[] = []

  function track<T extends Three.BufferGeometry>(geometry: T) {
    geometries.push(geometry)
    return geometry
  }
  function standard(color: string, options: Three.MeshStandardMaterialParameters = {}) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...options })
    materials.push(material)
    return material
  }
  function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d')!)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    textures.push(texture)
    return texture
  }
  function mesh(geometry: Three.BufferGeometry, material: Three.Material, x = 0, y = 0, z = 0) {
    const result = new THREE.Mesh(track(geometry), material)
    result.position.set(x, y, z)
    group.add(result)
    return result
  }
  function box(w: number, h: number, d: number, material: Three.Material, x: number, y: number, z: number) {
    return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z)
  }
  function instances(geometry: Three.BufferGeometry, material: Three.Material, spots: { x: number, y: number, z: number }[]) {
    const result = new THREE.InstancedMesh(track(geometry), material, spots.length)
    const dummy = new THREE.Object3D()
    spots.forEach((spot, i) => {
      dummy.position.set(spot.x, spot.y, spot.z)
      dummy.updateMatrix()
      result.setMatrixAt(i, dummy.matrix)
    })
    group.add(result)
    return result
  }
  // Rectangle outline centred on (cx, cy) with optional rounded corners.
  function rect(target: Three.Path, cx: number, cy: number, w: number, h: number, r = 0) {
    const x0 = cx - w / 2
    const y0 = cy - h / 2
    const x1 = cx + w / 2
    const y1 = cy + h / 2
    target.moveTo(x0 + r, y0)
    target.lineTo(x1 - r, y0)
    if (r) target.quadraticCurveTo(x1, y0, x1, y0 + r)
    target.lineTo(x1, y1 - r)
    if (r) target.quadraticCurveTo(x1, y1, x1 - r, y1)
    target.lineTo(x0 + r, y1)
    if (r) target.quadraticCurveTo(x0, y1, x0, y1 - r)
    target.lineTo(x0, y0 + r)
    if (r) target.quadraticCurveTo(x0, y0, x0 + r, y0)
    return target
  }
  // A frame (outer rectangle with a hole), extruded with a small bevel: this is where the soft wooden edges come from.
  function frame(outerW: number, outerH: number, wall: number, depth: number, bevel: number) {
    const shape = rect(new THREE.Shape(), 0, 0, outerW - 2 * bevel, outerH - 2 * bevel, 0.05) as Three.Shape
    shape.holes.push(rect(new THREE.Path(), 0, 0, outerW - 2 * wall, outerH - 2 * wall))
    return new THREE.ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    })
  }

  // Materials shared by everything of a kind.
  const woodTexture = canvasTexture(512, 512, (ctx) => {
    const random = seeded(7)
    ctx.fillStyle = '#8a5530'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 520; i++) {
      const y = random() * 512
      const dark = random() < 0.6
      ctx.strokeStyle = dark ? `rgba(48, 24, 10, ${0.05 + random() * 0.2})` : `rgba(200, 140, 80, ${0.04 + random() * 0.12})`
      ctx.lineWidth = 0.6 + random() * 2.4
      ctx.beginPath()
      ctx.moveTo(0, y)
      const bend = (random() - 0.5) * 10
      ctx.bezierCurveTo(170, y + bend, 340, y - bend, 512, y)
      ctx.stroke()
    }
  })
  woodTexture.wrapS = woodTexture.wrapT = THREE.RepeatWrapping
  woodTexture.repeat.set(0.8, 0.8)
  const wood = standard('#ffffff', { map: woodTexture, roughness: 0.55 })
  const blackMetal = standard('#16181c', { metalness: 0.6, roughness: 0.45 })
  const steel = standard('#aab0b8', { metalness: 0.9, roughness: 0.3, flatShading: true })
  const nickel = standard('#cfd3d8', { metalness: 0.95, roughness: 0.25 })
  const brass = standard('#b9923a', { metalness: 0.85, roughness: 0.35 })
  const rubber = standard('#15120f', { roughness: 0.8 })
  const felt = standard('#1d3a2b', { roughness: 1 })
  const paperTexture = canvasTexture(900, 420, () => {})
  const paper = standard('#ffffff', { map: paperTexture, roughness: 0.9 })
  const hole = standard('#050506', { roughness: 1 })

  // Case: bottom, wooden walls with rounded top edges, black top plate with a slot for the rotors.
  box(CASE_W - 0.04, 0.06, CASE_D - 0.04, wood, 0, 0.03, 0)
  const walls = frame(CASE_W, CASE_D, 0.06, CASE_H, 0.02)
  walls.rotateX(-Math.PI / 2)
  walls.translate(0, 0.02, 0)
  mesh(walls, wood)

  const plateShape = rect(new THREE.Shape(), 0, 0, CASE_W - 0.13, CASE_D - 0.13) as Three.Shape
  // Shape y becomes -z after the rotation, so +0.52 is the back of the case.
  plateShape.holes.push(rect(new THREE.Path(), 0, 0.52, 1.12, 0.36))
  const plate = new THREE.ExtrudeGeometry(plateShape, { depth: 0.03, bevelEnabled: false })
  plate.rotateX(-Math.PI / 2)
  mesh(plate, blackMetal, 0, PLATE_Y - 0.03, 0)
  box(1.14, 0.02, 0.38, hole, 0, 0.2, -0.52)

  // Rotors: knurled steel wheels with a ring of letters, only their tops show through the slot.
  const ringTexture = canvasTexture(26 * 64, 106, (ctx) => {
    ctx.fillStyle = '#e8dfc8'
    ctx.fillRect(0, 0, 26 * 64, 106)
    ctx.fillStyle = '#16120d'
    ctx.font = 'bold 46px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < 26; i++) {
      ctx.save()
      // Rotated so the letters read left to right along the wheel's axis, tops towards the back.
      ctx.translate(i * 64 + 32, 53)
      ctx.rotate(Math.PI / 2)
      ctx.fillText(ALPHABET[i]!, 0, 0)
      ctx.restore()
    }
  })
  ringTexture.wrapS = THREE.RepeatWrapping
  const ringMaterial = standard('#ffffff', { map: ringTexture, roughness: 0.7 })
  const bodyGeometry = new THREE.CylinderGeometry(0.17, 0.17, 0.15, 26, 1)
  bodyGeometry.rotateZ(Math.PI / 2)
  const ringGeometry = new THREE.CylinderGeometry(0.176, 0.176, 0.075, 26, 1, true)
  ringGeometry.rotateZ(Math.PI / 2)
  geometries.push(bodyGeometry, ringGeometry)
  const rotorX = [-0.34, 0, 0.34]
  rotorX.forEach((x, i) => {
    const rotor = new THREE.Group()
    rotor.add(new THREE.Mesh(bodyGeometry, steel), new THREE.Mesh(ringGeometry, ringMaterial))
    rotor.position.set(x, 0.43, -0.52)
    rotor.rotation.x = 0.35 + i * 0.9
    group.add(rotor)
  })

  // Keys and lamps. Letters come from one strip of 26 cells.
  function letterStrip(foreground: string, background: string) {
    return canvasTexture(26 * 64, 64, (ctx) => {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, 26 * 64, 64)
      ctx.fillStyle = foreground
      ctx.font = 'bold 40px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < 26; i++) ctx.fillText(ALPHABET[i]!, i * 64 + 32, 35)
    })
  }
  const bezel = () => new THREE.TorusGeometry(1, 0.12, 4, 14).rotateX(Math.PI / 2)

  const keySpots = layout([0.26, 0.42, 0.58], KEY_SPACING)
  const lampSpots = layout([-0.25, -0.09, 0.07], KEY_SPACING)

  const keyCapGeometry = new THREE.CylinderGeometry(0.062, 0.066, 0.055, 14)
  instances(keyCapGeometry, rubber, keySpots.map(s => ({ x: s.x, y: PLATE_Y + 0.0275, z: s.z })))
  instances(bezel().scale(0.074, 0.074, 0.074), nickel, keySpots.map(s => ({ x: s.x, y: PLATE_Y + 0.012, z: s.z })))
  // All 26 key letters in one mesh: discs whose UVs point at their own cell of the strip.
  const keyLetterTexture = letterStrip('#f1ead6', '#15120f')
  const keyLetters = (() => {
    const positions: number[] = []
    const uvs: number[] = []
    const normals: number[] = []
    for (let i = 0; i < 26; i++) {
      const disc = new THREE.CircleGeometry(0.056, 14).rotateX(-Math.PI / 2).toNonIndexed()
      const position = disc.getAttribute('position')
      const uv = disc.getAttribute('uv')
      for (let v = 0; v < position.count; v++) {
        positions.push(position.getX(v) + keySpots[i]!.x, PLATE_Y + 0.0565, position.getZ(v) + keySpots[i]!.z)
        normals.push(0, 1, 0)
        uvs.push((i + uv.getX(v)) / 26, uv.getY(v))
      }
      disc.dispose()
    }
    const merged = new THREE.BufferGeometry()
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    return merged
  })()
  mesh(keyLetters, standard('#ffffff', { map: keyLetterTexture, roughness: 0.4 }))

  // Lamps: one material each, so one can light up. Lit means a warm yellow colour and glow, never opacity.
  instances(bezel().scale(0.058, 0.058, 0.058), nickel, lampSpots.map(s => ({ x: s.x, y: PLATE_Y + 0.004, z: s.z })))
  const lampTexture = letterStrip('#1b1a16', '#ffffff')
  const lampGeometry = new THREE.CircleGeometry(0.05, 16).rotateX(-Math.PI / 2)
  geometries.push(lampGeometry)
  const UNLIT = '#5c584d'
  const LIT = '#ffd84a'
  const lamps = lampSpots.map((spot, i) => {
    const texture = lampTexture.clone()
    texture.repeat.set(1 / 26, 1)
    texture.offset.set(i / 26, 0)
    texture.needsUpdate = true
    textures.push(texture)
    const material = standard(UNLIT, { map: texture, emissiveMap: texture, emissive: '#000000', roughness: 0.25 })
    const lamp = new THREE.Mesh(lampGeometry, material)
    lamp.position.set(spot.x, PLATE_Y + 0.012, spot.z)
    group.add(lamp)
    return material
  })
  // Light spilling from the lit lamp onto the plate.
  const glow = new THREE.PointLight('#ffb040', 0, 1.6, 1.5)
  group.add(glow)

  // Plugboard on the front: three rows of letter sockets, with a few cables.
  const FRONT = CASE_D / 2
  box(1.62, 0.34, 0.02, blackMetal, 0, 0.27, FRONT + 0.01)
  const socketSpots = ROWS.flatMap((row, r) => [...row].map((letter, i) => ({
    letter,
    x: (i - (row.length - 1) / 2) * 0.17,
    y: 0.37 - r * 0.1,
  })))
  const socketHoles: { x: number, y: number, z: number }[] = []
  for (const spot of socketSpots) {
    socketHoles.push({ x: spot.x - 0.034, y: spot.y, z: FRONT + 0.021 }, { x: spot.x + 0.034, y: spot.y, z: FRONT + 0.021 })
  }
  instances(new THREE.TorusGeometry(0.026, 0.006, 4, 12), nickel, socketHoles)
  instances(new THREE.CircleGeometry(0.02, 10), hole, socketHoles)

  const socketOf = (letter: string) => socketSpots.find(s => s.letter === letter)!
  const cableEnds: { x: number, y: number, z: number }[] = []
  const cablePairs = [['A', 'J'], ['S', 'O'], ['P', 'L'], ['E', 'R'], ['C', 'H']]
  for (const [from, to] of cablePairs) {
    const a = socketOf(from!)
    const b = socketOf(to!)
    // Each cable plugs into the right hole of one socket and the left hole of the other, then hangs in a loop.
    const start = new THREE.Vector3(a.x + 0.034, a.y, FRONT + 0.02)
    const end = new THREE.Vector3(b.x - 0.034, b.y, FRONT + 0.02)
    cableEnds.push({ x: start.x, y: start.y, z: FRONT + 0.021 }, { x: end.x, y: end.y, z: FRONT + 0.021 })
    const bottom = Math.max(0.06, Math.min(start.y, end.y) - 0.14 - Math.abs(start.x - end.x) * 0.06)
    const curve = new THREE.CatmullRomCurve3([
      start.clone().setZ(FRONT + 0.14),
      new THREE.Vector3(start.x + (end.x - start.x) * 0.18, (start.y + bottom) / 2, FRONT + 0.2),
      new THREE.Vector3((start.x + end.x) / 2, bottom, FRONT + 0.24),
      new THREE.Vector3(end.x - (end.x - start.x) * 0.18, (end.y + bottom) / 2, FRONT + 0.2),
      end.clone().setZ(FRONT + 0.14),
    ])
    mesh(new THREE.TubeGeometry(curve, 28, 0.011, 5), rubber)
  }
  // Plug: a metal pin in the socket and a black grip in front of it.
  const pinGeometry = new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8).rotateX(Math.PI / 2)
  const gripGeometry = new THREE.CylinderGeometry(0.024, 0.02, 0.08, 10).rotateX(Math.PI / 2)
  instances(pinGeometry, nickel, cableEnds.map(p => ({ ...p, z: FRONT + 0.06 })))
  instances(gripGeometry, rubber, cableEnds.map(p => ({ ...p, z: FRONT + 0.1 })))

  // Lid: opened at the back, leaning a little further than upright, with green felt and a card inside.
  const lid = new THREE.Group()
  const lidFrame = frame(CASE_W, 0.9, 0.06, 0.1, 0.02)
  lidFrame.translate(0, 0.45, 0.02)
  geometries.push(lidFrame)
  lid.add(new THREE.Mesh(lidFrame, wood))
  const lidBack = new THREE.Mesh(track(new THREE.BoxGeometry(CASE_W - 0.04, 0.88, 0.04)), wood)
  lidBack.position.set(0, 0.45, 0.0)
  const lidFelt = new THREE.Mesh(track(new THREE.BoxGeometry(CASE_W - 0.14, 0.76, 0.01)), felt)
  lidFelt.position.set(0, 0.45, 0.03)
  const lidCard = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.42, 0.005)), paper)
  lidCard.position.set(0, 0.5, 0.04)
  lid.add(lidBack, lidFelt, lidCard)
  lid.position.set(0, CASE_H, -CASE_D / 2 + 0.03)
  // Negative x rotation tips the top of the lid backwards, away from the player.
  lid.rotation.x = -0.22
  group.add(lid)
  for (const x of [-0.7, 0.7]) box(0.16, 0.05, 0.03, brass, x, CASE_H - 0.02, -CASE_D / 2 - 0.01)
  // A brass clasp on the front.
  box(0.14, 0.12, 0.02, brass, 0, CASE_H - 0.1, FRONT + 0.012)

  let lit = -1
  function setLamp(letter: string | null) {
    const index = letter ? ALPHABET.indexOf(letter.toUpperCase()) : -1
    if (index === lit) return
    if (lit >= 0) {
      lamps[lit]!.color.set(UNLIT)
      lamps[lit]!.emissive.set('#000000')
    }
    lit = index
    if (index < 0) {
      glow.intensity = 0
      return
    }
    lamps[index]!.color.set(LIT)
    lamps[index]!.emissive.set('#ffb020')
    lamps[index]!.emissiveIntensity = 3
    glow.position.set(lampSpots[index]!.x, PLATE_Y + 0.08, lampSpots[index]!.z)
    glow.intensity = 0.35
  }

  function setPaper(typed: string, coded: string) {
    const ctx = (paperTexture.image as HTMLCanvasElement).getContext('2d')!
    ctx.fillStyle = '#e8dfc8'
    ctx.fillRect(0, 0, 900, 420)
    ctx.font = 'bold 72px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const start = Math.floor(Math.max(0, typed.length - 1) / PAPER_LETTERS) * PAPER_LETTERS
    for (let i = start; i < typed.length; i++) {
      const x = 65 + ((i - start) % PAPER_COLUMNS) * 70
      const y = 70 + Math.floor((i - start) / PAPER_COLUMNS) * 190
      ctx.fillStyle = '#16120d'
      ctx.fillText(typed[i]!, x, y)
      ctx.fillStyle = '#a3201a'
      ctx.fillText(coded[i]!, x, y + 78)
    }
    paperTexture.needsUpdate = true
  }
  setPaper('', '')

  function dispose() {
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) material.dispose()
    for (const texture of textures) texture.dispose()
  }

  return { group, setLamp, setPaper, dispose }
}
