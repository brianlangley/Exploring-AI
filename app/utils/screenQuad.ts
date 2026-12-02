import type * as Three from 'three'

type ThreeModule = typeof Three
export type Point = [number, number]
// The simulated computer is designed at this size, then scaled onto the monitor.
export const MOCK_WIDTH = 1280
export const MOCK_HEIGHT = 704

// The four corners of a flat screen mesh, in world space (order not defined): the vertices farthest into each corner
// of the panel, so a monitor tilted back gives a true trapezoid instead of a box around it.
export function findPanelCorners(THREE: ThreeModule, mesh: Three.Mesh): Three.Vector3[] {
  const positions = mesh.geometry.getAttribute('position')
  const normals = mesh.geometry.getAttribute('normal')
  const normal = new THREE.Vector3()
  const vector = new THREE.Vector3()
  for (let index = 0; index < normals.count; index++) normal.add(vector.fromBufferAttribute(normals, index))
  normal.normalize()
  const up = Math.abs(normal.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
  const right = up.clone().cross(normal).normalize()
  const screenUp = new THREE.Vector3().crossVectors(normal, right)

  mesh.updateWorldMatrix(true, false)
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
    let best = 0
    let bestScore = -Infinity
    for (let index = 0; index < positions.count; index++) {
      vector.fromBufferAttribute(positions, index)
      const score = sx! * vector.dot(right) + sy! * vector.dot(screenUp)
      if (score > bestScore) {
        bestScore = score
        best = index
      }
    }
    return vector.fromBufferAttribute(positions, best).clone().applyMatrix4(mesh.matrixWorld)
  })
}

// Order four page points as top-left, top-right, bottom-right, bottom-left.
export function sortQuad(points: Point[]): Point[] {
  const [first, second, third, fourth] = [...points].sort((a, b) => a[1] - b[1])
  const [topLeft, topRight] = [first!, second!].sort((a, b) => a[0] - b[0])
  const [bottomLeft, bottomRight] = [third!, fourth!].sort((a, b) => a[0] - b[0])
  return [topLeft!, topRight!, bottomRight!, bottomLeft!]
}

// Flat CSS transform that lays a width x height box (origin top-left) over the quad. The demo camera looks straight at
// the glass, so the quad is a rectangle. Never use a perspective transform (matrix3d) here: browsers then clip glyphs.
export function quadToTransform(width: number, height: number, quad: Point[]): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad as [Point, Point, Point, Point]
  const left = (x0 + x3) / 2
  const top = (y0 + y1) / 2
  return `translate(${left}px, ${top}px) scale(${((x1 + x2) / 2 - left) / width}, ${((y2 + y3) / 2 - top) / height})`
}
