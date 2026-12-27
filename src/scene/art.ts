import * as THREE from 'three'
import { seeded } from './pathways'

// Made-up content for the phone screens and the book. No real app, video, person or text is shown.
const INK = '#0e1c24', DEEP = '#1d4a5c', SKY = '#7fdcf2', PALE = '#eaf6f4', CORAL = '#ff8a6b', SUN = '#ffd166', LEAF = '#5fb98a', SKIN = '#e9b58c'

export const SCREEN = { width: 0.64, height: 1.36 }
const W = 256, H = Math.round((W * SCREEN.height) / SCREEN.width)
export const PAGE = { width: 0.7, height: 0.96 }
const PW = 380, PH = Math.round((PW * PAGE.height) / PAGE.width)

/** Texture pixels per drawing unit, so a screen stays sharp on a large display. */
const SHARP = 1.5

type Pen = CanvasRenderingContext2D

function paint(width: number, height: number, draw: (g: Pen) => void) {
  const canvas = Object.assign(document.createElement('canvas'), { width: width * SHARP, height: height * SHARP })
  const g = canvas.getContext('2d')!
  g.scale(SHARP, SHARP)
  g.lineCap = g.lineJoin = 'round'
  draw(g)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

const box = (g: Pen, color: string, x: number, y: number, w: number, h: number, r = 0) => {
  g.fillStyle = color
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
const disc = (g: Pen, color: string, x: number, y: number, r: number, squash = 1) => {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2)
  g.fill()
}
const shape = (g: Pen, color: string, ...points: [number, number][]) => {
  g.fillStyle = color
  g.beginPath()
  points.forEach(([x, y]) => g.lineTo(x, y))
  g.fill()
}
const line = (g: Pen, color: string, width: number, ...points: [number, number][]) => {
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  points.forEach(([x, y]) => g.lineTo(x, y))
  g.stroke()
}

/** What the clips show, in feed order. Neighbours differ a lot, because that jump is the point. */
const clips: ((g: Pen) => void)[] = [
  // Sunset at sea
  (g) => {
    box(g, CORAL, 0, 0, W, H)
    box(g, SUN, 0, 210, W, 130)
    disc(g, PALE, 128, 330, 62)
    box(g, DEEP, 0, 330, W, H)
    ;[352, 382, 416, 456].forEach((y, i) => box(g, SUN, 88 - i * 14, y, 80 + i * 28, 8, 4))
  },
  // Cat
  (g) => {
    box(g, SUN, 0, 0, W, H)
    shape(g, INK, [52, 170], [64, 280], [120, 200])
    shape(g, INK, [204, 170], [192, 280], [136, 200])
    disc(g, INK, 128, 280, 88, 0.92)
    disc(g, LEAF, 94, 268, 20)
    disc(g, LEAF, 162, 268, 20)
    box(g, INK, 90, 250, 8, 36, 4)
    box(g, INK, 158, 250, 8, 36, 4)
    shape(g, CORAL, [116, 300], [140, 300], [128, 314])
    for (const side of [-1, 1]) for (const dy of [-8, 8]) line(g, PALE, 3, [128 + side * 34, 312 + dy / 2], [128 + side * 106, 308 + dy * 2])
    disc(g, INK, 128, 480, 96, 1.2)
  },
  // Breaking news
  (g) => {
    box(g, '#c8452f', 0, 0, W, H)
    shape(g, SUN, [128, 74], [186, 172], [70, 172])
    box(g, INK, 122, 106, 12, 34, 6)
    disc(g, INK, 128, 155, 7)
    disc(g, INK, 128, 420, 84, 1.15)
    disc(g, SKIN, 128, 284, 50, 1.15)
    box(g, PALE, 0, 392, W, 62)
    box(g, INK, 18, 406, 190, 13, 4)
    box(g, INK, 18, 428, 140, 13, 4)
  },
  // Dancer under a spotlight
  (g) => {
    box(g, INK, 0, 0, W, H)
    shape(g, DEEP, [96, 0], [160, 0], [250, 470], [6, 470])
    disc(g, SKY, 128, 462, 104, 0.2)
    disc(g, SKIN, 136, 168, 26)
    line(g, CORAL, 34, [134, 218], [122, 296])
    line(g, SKIN, 15, [142, 212], [196, 176], [214, 116])
    line(g, SKIN, 15, [126, 214], [70, 236], [48, 190])
    line(g, PALE, 19, [122, 304], [164, 372], [142, 452])
    line(g, PALE, 19, [118, 304], [84, 376], [44, 432])
  },
  // Burger
  (g) => {
    box(g, PALE, 0, 0, W, H)
    disc(g, SKY, 128, 290, 122)
    box(g, '#d9893d', 48, 208, 160, 74, 40)
    for (const [x, y] of [[92, 230], [126, 222], [162, 232], [110, 248], [148, 252]]) disc(g, PALE, x, y, 4)
    box(g, LEAF, 38, 278, 180, 18, 9)
    box(g, SUN, 46, 294, 164, 14, 4)
    box(g, '#6b3524', 44, 306, 168, 34, 14)
    box(g, CORAL, 48, 338, 160, 12, 6)
    box(g, '#d9893d', 48, 350, 160, 38, 18)
  },
  // Football
  (g) => {
    ;[0, 1, 2, 3, 4, 5].forEach((i) => box(g, i % 2 ? '#3f9a6c' : LEAF, 0, i * 100, W, 100))
    g.strokeStyle = PALE
    g.lineWidth = 6
    g.strokeRect(40, -10, 176, 130)
    g.beginPath()
    g.arc(128, 120, 44, 0, Math.PI)
    g.stroke()
    disc(g, SKIN, 104, 262, 22)
    line(g, CORAL, 38, [104, 306], [98, 352])
    line(g, INK, 19, [94, 374], [66, 440])
    line(g, INK, 19, [104, 374], [156, 408])
    disc(g, PALE, 196, 404, 24)
    disc(g, INK, 196, 404, 9)
  },
  // Someone talking to the camera
  (g) => {
    box(g, SKY, 0, 0, W, H)
    box(g, PALE, 24, 60, 208, 84, 22)
    shape(g, PALE, [96, 140], [136, 140], [110, 172])
    box(g, INK, 46, 84, 160, 13, 6)
    box(g, INK, 46, 108, 104, 13, 6)
    disc(g, CORAL, 128, 520, 122, 1.1)
    disc(g, INK, 128, 290, 82, 1.08)
    disc(g, SKIN, 128, 306, 64, 1.18)
    disc(g, INK, 104, 296, 8)
    disc(g, INK, 152, 296, 8)
    disc(g, '#8c2f22', 128, 342, 22, 0.8)
  },
  // City at night
  (g) => {
    const random = seeded(311)
    box(g, INK, 0, 0, W, H)
    disc(g, PALE, 186, 92, 30)
    ;[[0, 210, 74], [70, 140, 62], [128, 250, 58], [182, 176, 74]].forEach(([x, y, w], i) => {
      box(g, i % 2 ? DEEP : '#16323f', x, y, w, H)
      for (let wy = y + 18; wy < H; wy += 28) for (let wx = x + 12; wx < x + w - 14; wx += 20) if (random() > 0.42) box(g, SUN, wx, wy, 9, 14, 1)
    })
  },
  // Things for sale
  (g) => {
    box(g, CORAL, 0, 0, W, H)
    disc(g, SUN, 128, 262, 112)
    shape(g, INK, [40, 316], [40, 238], [86, 224], [132, 268], [206, 286], [218, 316])
    box(g, PALE, 34, 314, 188, 22, 11)
    line(g, PALE, 6, [92, 250], [112, 234])
    line(g, PALE, 6, [108, 264], [128, 248])
    box(g, INK, 128, 116, 104, 46, 10)
    box(g, SUN, 142, 132, 76, 14, 6)
  },
  // Road trip
  (g) => {
    box(g, SKY, 0, 0, W, H)
    shape(g, DEEP, [0, 250], [70, 150], [136, 236], [190, 176], [W, 250])
    box(g, LEAF, 0, 248, W, H)
    shape(g, INK, [112, 248], [144, 248], [W + 40, H], [-40, H])
    ;[[268, 6, 20], [308, 9, 34], [368, 14, 52], [456, 20, 76]].forEach(([y, w, h]) => box(g, SUN, 128 - w / 2, y, w, h, 3))
  },
  // Numbers going up
  (g) => {
    box(g, INK, 0, 0, W, H)
    ;[150, 220, 290, 360].forEach((y) => box(g, DEEP, 24, y, 208, 4))
    line(g, LEAF, 13, [30, 352], [80, 300], [118, 326], [164, 232], [222, 146])
    shape(g, LEAF, [236, 112], [240, 176], [190, 138])
    ;[0, 1, 2].forEach((i) => disc(g, SUN, 70 + i * 34, 424 - i * 14, 26))
  },
]

/** A long, single scene for the study in which one group watched one continuous video. */
const wholeVideo = (g: Pen) => {
  box(g, PALE, 0, 0, W, H)
  disc(g, SUN, 176, 130, 40)
  shape(g, SKY, [-20, 330], [86, 150], [168, 290], [212, 226], [W + 30, 330])
  shape(g, DEEP, [-20, 400], [60, 280], [150, 372], [W + 20, 262], [W + 20, 420])
  box(g, LEAF, 0, 390, W, H)
  line(g, PALE, 16, [120, H], [150, 480], [96, 430], [130, 396])
}

function controls(g: Pen) {
  const x = W - 32
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(x, 318)
  g.bezierCurveTo(x - 34, 296, x - 14, 274, x, 290)
  g.bezierCurveTo(x + 14, 274, x + 34, 296, x, 318)
  g.fill()
  box(g, '#ffffff', x - 15, 342, 30, 24, 10)
  shape(g, '#ffffff', [x - 10, 362], [x + 2, 362], [x - 10, 374])
  shape(g, '#ffffff', [x + 16, 402], [x - 2, 388], [x - 2, 416])
  box(g, '#ffffff', x - 16, 397, 18, 10, 4)
  const shade = g.createLinearGradient(0, H - 130, 0, H)
  shade.addColorStop(0, '#0e1c2400')
  shade.addColorStop(1, '#0e1c24d0')
  g.fillStyle = shade
  g.fillRect(0, H - 130, W, 130)
  disc(g, '#ffffff', 34, H - 62, 15)
  box(g, '#ffffff', 58, H - 72, 86, 9, 4)
  box(g, '#ffffffb0', 58, H - 56, 128, 8, 4)
}

export const clipArt = () => clips.map((draw) => paint(W, H, (g) => (draw(g), controls(g))))
export const wholeVideoArt = () => paint(W, H, wholeVideo)

/** Four pages of unreadable lines standing in for text: plain, chapter start, with a picture, and end of a chapter. */
export function pageArt() {
  const paper = '#f7edd4', ink = '#5d4c33'
  const text = (g: Pen, from: number, to: number, seed: number) => {
    const random = seeded(seed), left = 40, full = PW - 80
    let sentence = 0
    for (let y = from; y < to; y += 19) {
      const start = sentence === 0, last = sentence > 3 && random() > 0.7
      box(g, ink, left + (start ? 24 : 0), y, (last ? full * (0.3 + random() * 0.45) : full) - (start ? 24 : 0), 6, 3)
      sentence = last ? 0 : sentence + 1
    }
  }
  const page = (draw: (g: Pen) => void) => paint(PW, PH, (g) => {
    box(g, paper, 0, 0, PW, PH)
    g.globalAlpha = 0.72
    draw(g)
    box(g, ink, PW / 2 - 9, PH - 30, 18, 6, 3)
  })
  return [
    page((g) => text(g, 44, PH - 52, 21)),
    page((g) => {
      box(g, ink, 84, 100, PW - 168, 16, 5)
      box(g, ink, 132, 130, PW - 264, 9, 4)
      text(g, 206, PH - 52, 58)
    }),
    page((g) => {
      g.globalAlpha = 1
      box(g, '#f0c56b', 40, 44, PW - 80, 200, 4)
      disc(g, paper, 250, 112, 30)
      shape(g, '#b3703a', [40, 244], [40, 196], [130, 122], [214, 214], [262, 176], [PW - 40, 230], [PW - 40, 244])
      g.globalAlpha = 0.72
      text(g, 272, PH - 52, 133)
    }),
    page((g) => text(g, 44, PH - 190, 87)),
  ]
}

/** Side of the grid in `swarmArt`, in pictures. */
export const SWARM_GRID = 4
/** Small clips and notification signs on one sheet, for the pieces that flood the brain. */
export const swarmArt = () => paint(1024, 1024, (g) => {
  const cell = 1024 / SWARM_GRID, scale = (cell - 12) / H
  const signs: ((g: Pen) => void)[] = [
    (g) => {
      disc(g, '#ff5a52', 128, 128, 84)
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.moveTo(128, 178)
      g.bezierCurveTo(50, 126, 92, 70, 128, 108)
      g.bezierCurveTo(164, 70, 206, 126, 128, 178)
      g.fill()
    },
    (g) => {
      box(g, SKY, 34, 62, 188, 112, 34)
      shape(g, SKY, [66, 160], [112, 170], [70, 208])
      ;[84, 128, 172].forEach((x) => disc(g, INK, x, 118, 12))
    },
    (g) => {
      disc(g, SUN, 128, 128, 84)
      box(g, INK, 117, 74, 22, 70, 11)
      disc(g, INK, 128, 170, 13)
    },
    (g) => {
      box(g, PALE, 40, 66, 176, 124, 30)
      shape(g, INK, [104, 96], [104, 160], [160, 128])
    },
    (g) => {
      disc(g, '#ff5a52', 128, 128, 74)
      line(g, '#ffffff', 20, [98, 128], [158, 128])
      line(g, '#ffffff', 20, [128, 98], [128, 158])
    },
  ]
  for (let i = 0; i < SWARM_GRID ** 2; i++) {
    g.save()
    g.translate((i % SWARM_GRID) * cell, Math.floor(i / SWARM_GRID) * cell)
    if (i < clips.length) {
      g.translate((cell - W * scale) / 2, 6)
      g.scale(scale, scale)
      g.beginPath()
      g.roundRect(0, 0, W, H, 34)
      g.clip()
      clips[i](g)
    } else signs[(i - clips.length) % signs.length](g)
    g.restore()
  }
})

/** One line of a book. */
export const lineArt = () => paint(256, 256, (g) => {
  box(g, '#f7edd4', 6, 92, 244, 72, 10)
  box(g, '#5d4c33', 28, 110, 120, 12, 6)
  box(g, '#5d4c33', 160, 110, 66, 12, 6)
  box(g, '#5d4c33', 28, 134, 168, 12, 6)
})
