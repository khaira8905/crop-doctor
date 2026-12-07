import { useEffect, useRef } from 'react'

/**
 * Small leaves and pollen that drift off the mouse pointer, and a burst of them on every tap or
 * click. Drawn on one canvas above the page that ignores the pointer. The loop only runs while
 * something is moving, and nothing is drawn when the person asks for reduced motion.
 */
const COLOURS = ['#43A047', '#7CC576', '#F2B321', '#F8D36B', '#2E7D4F']
const MAX = 140

interface Bit {
  x: number; y: number; vx: number; vy: number
  rot: number; vr: number; size: number; life: number; ttl: number
  colour: string; leaf: boolean
}

export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const bits: Bit[] = []
    const ring = { x: -100, y: -100, tx: -100, ty: -100, on: false }
    const finePointer = window.matchMedia('(pointer: fine)').matches
    let raf = 0
    let last = performance.now()
    let lastSpawn = { x: 0, y: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const spawn = (x: number, y: number, n: number, speed: number) => {
      for (let i = 0; i < n && bits.length < MAX; i++) {
        const a = Math.random() * Math.PI * 2
        const s = speed * (0.4 + Math.random() * 0.8)
        bits.push({
          x, y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - speed * 0.3,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.2,
          size: 3 + Math.random() * 5,
          life: 0,
          ttl: 650 + Math.random() * 600,
          colour: COLOURS[(Math.random() * COLOURS.length) | 0],
          leaf: Math.random() < 0.7,
        })
      }
      start()
    }

    const draw = (now: number) => {
      const dt = Math.min(48, now - last)
      last = now
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

      if (finePointer && ring.on) {
        ring.x += (ring.tx - ring.x) * 0.2
        ring.y += (ring.ty - ring.y) * 0.2
        ctx.beginPath()
        ctx.arc(ring.x, ring.y, 16, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(242,179,33,0.55)'
        ctx.lineWidth = 2
        ctx.stroke()
      }

      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        b.life += dt
        if (b.life >= b.ttl) { bits.splice(i, 1); continue }
        const k = dt / 16
        b.vy += 0.045 * k // gravity: leaves settle
        b.vx *= 0.985
        b.x += b.vx * k + Math.sin((b.life + b.size * 50) / 180) * 0.25 * k
        b.y += b.vy * k
        b.rot += b.vr * k
        const fade = 1 - b.life / b.ttl
        ctx.save()
        ctx.globalAlpha = fade
        ctx.translate(b.x, b.y)
        ctx.rotate(b.rot)
        ctx.fillStyle = b.colour
        ctx.beginPath()
        if (b.leaf) ctx.ellipse(0, 0, b.size * 0.45, b.size, 0, 0, Math.PI * 2)
        else ctx.arc(0, 0, b.size * 0.35, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      const ringMoving = finePointer && ring.on && (Math.abs(ring.tx - ring.x) > 0.3 || Math.abs(ring.ty - ring.y) > 0.3)
      if (bits.length > 0 || ringMoving) raf = requestAnimationFrame(draw)
      else {
        raf = 0
        if (!ringMoving && finePointer && ring.on) {
          // Leave the ring drawn where the pointer rests.
          ctx.beginPath()
          ctx.arc(ring.x, ring.y, 16, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(242,179,33,0.55)'
          ctx.lineWidth = 2
          ctx.stroke()
        }
      }
    }

    const start = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      ring.tx = e.clientX
      ring.ty = e.clientY
      if (!ring.on) { ring.x = e.clientX; ring.y = e.clientY; ring.on = true }
      const dx = e.clientX - lastSpawn.x
      const dy = e.clientY - lastSpawn.y
      if (dx * dx + dy * dy > 18 * 18) {
        lastSpawn = { x: e.clientX, y: e.clientY }
        spawn(e.clientX, e.clientY, 1, 1.2)
      }
      start()
    }
    const onDown = (e: PointerEvent) => spawn(e.clientX, e.clientY, e.pointerType === 'mouse' ? 10 : 14, 3.2)
    const onLeave = () => { ring.on = false; start() }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />
}
