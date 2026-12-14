// A fox courier drawn around the centre of the face. The pavement is y=210.
export function courier(ctx, action, clock, grip) {
  const ink = '#27213e', fur = '#e86935', cream = '#fff0cd'
  const coat = grip ? '#ffbc32' : '#7860de'
  const run = action === 'run'
  const stride = run ? Math.sin(clock * Math.PI * 5) : 0
  const bounce = run ? -10 * Math.abs(stride) : 2 * Math.sin(clock * 4)
  const happy = ['shelter','wave'].includes(action)
  const surprised = ['rain','spot'].includes(action)

  function paint(shape, fill, weight = 3, edge = ink) {
    const p = typeof shape === 'string' ? new Path2D(shape) : shape
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(p)
    }
    if (weight) {
      ctx.lineWidth = weight
      ctx.strokeStyle = edge
      ctx.stroke(p)
    }
  }
  function dot(x, y, w, h, color, weight = 0) {
    const p = new Path2D()
    p.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
    paint(p, color, weight)
  }
  function sleeve(side, x, y) {
    const bend = side * (run ? 62 : 45)
    const curve = 'M'+side*24+' 63 Q'+bend+' '+(y > 60 ? 92 : 74)+' '+x+' '+y
    paint(curve, null, 21)
    paint(curve, null, 15, coat)
    dot(x, y, 10, 10, cream, 3)
  }

  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  // Tail and split stride. Only the swinging foot lifts from the ground.
  paint('M-14 140 Q-88 162 -78 64 Q-62 82 -42 84 Q-16 90 -14 140Z', fur)
  paint('M-76 69 Q-63 84 -46 85 L-57 93 L-53 99 L-73 103 Q-79 87 -76 69', cream, 0)
  for (const side of [-1,1]) {
    const foot = side * (18 + 32 * stride)
    const level = 200 - (run ? 20 * Math.max(0, side * Math.cos(clock * Math.PI * 5)) : 0)
    paint('M'+side*15+' 124 L'+foot+' '+level, null, 16)
    dot(foot + 4, level, 15, 8, '#3ebabb', 3)
  }
  ctx.translate(0, bounce)
  if (action === 'shelter') sleeve(-1, -72, 25 + 9 * Math.sin(clock * 10))
  else sleeve(-1, -43 - 20 * stride, 102 + 25 * stride)
  if (grip) sleeve(1, grip.x, grip.y - bounce)
  else if (action === 'wave') sleeve(1, 78 + 9 * Math.sin(clock * 11), 9)
  else if (action === 'spot') sleeve(1, 87, 47)
  else sleeve(1, 43 + 20 * stride, 86 - 28 * stride)

  paint('M-23 39 Q-39 65 -39 131 Q0 146 39 131 Q39 65 23 39Z', coat)
  paint('M0 60 V135', null, 3)
  paint('M-30 93 l20 8 M30 93 l-20 8', null, 4)
  paint('M-32 37 L32 37 L29 58 Q0 76 -29 58Z', '#22b6ae')
  ctx.rotate(run ? .14 : .055 * Math.sin(clock * 3))
  paint('M-49 -12 L-50 -63 Q-46 -72 -17 -38 Q0 -44 17 -38 Q46 -72 50 -63 L49 -12 L60 9 Q47 42 0 48 Q-47 42 -60 9Z', fur, 4)
  paint('M-43 -28 L-44 -54 L-26 -35 M43 -28 L44 -54 L26 -35', '#883849', 0)
  paint('M-56 10 Q-23 -4 0 15 Q23 -4 56 10 Q41 40 0 46 Q-41 40 -56 10', cream, 0)
  for (const side of [-1,1]) {
    const x = side * 22
    dot(side*34, 13, 7, 4, '#f6a17d')
    if (happy) paint('M'+(x-7)+' 1 q7 -12 14 0', null, 4)
    else {
      if (surprised) dot(x, -5, 12, 14, 'white', 2)
      dot(x+3, -5, 6, 9, ink)
      dot(x+5, -9, 2, 2, 'white')
    }
  }
  dot(0, 12, 7, 5, ink)
  if (surprised) dot(0, 27, 5, 6, ink)
  else paint(happy ? 'M-10 22 Q0 36 10 22' : 'M-6 26 Q0 22 6 26', null, 3)
  ctx.restore()
}
