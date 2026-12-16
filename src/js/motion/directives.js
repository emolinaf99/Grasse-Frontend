// Directivas de movimiento reutilizables. Cada una limpia sus propios
// triggers/tweens al desmontar el elemento (sin fugas de memoria).
import { gsap, ScrollTrigger, reducedMotion, EASE } from './gsap.js'

const CLEAN = Symbol('motionCleanup')
const addCleanup = (el, fn) => { (el[CLEAN] ||= []).push(fn) }
const runCleanup = (el) => { (el[CLEAN] || []).forEach((f) => f()); el[CLEAN] = [] }

/**
 * v-reveal — aparición al hacer scroll.
 *   v-reveal                                  → el elemento sube y aparece
 *   v-reveal="{ children: '.card' }"          → stagger sobre los hijos que coincidan
 *   opciones: y, duration, delay, stagger, start
 * Los hijos agregados después (listas asíncronas, filtros) también se animan.
 */
function playReveal(el, opts) {
  const { children, y = 40, duration = 1.1, delay = 0, stagger = 0.08, start = 'top 88%' } = opts
  const targets = children
    ? [...el.querySelectorAll(children)].filter((n) => !n.dataset.mv)
    : el.dataset.mv ? [] : [el]
  if (!targets.length) return
  targets.forEach((n) => { n.dataset.mv = '1' })
  if (reducedMotion()) return
  gsap.set(targets, { opacity: 0, y })
  ScrollTrigger.batch(targets, {
    start,
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        opacity: 1, y: 0, duration, delay, stagger, ease: EASE.out,
        clearProps: 'transform,opacity',
      }),
  })
}
export const vReveal = {
  mounted(el, { value }) {
    const opts = value || {}
    playReveal(el, opts)
    addCleanup(el, () => ScrollTrigger.getAll().forEach((t) => {
      const nodes = t.trigger ? [t.trigger] : []
      if (nodes.some((n) => el === n || el.contains(n))) t.kill()
    }))
  },
  updated(el, { value }) { playReveal(el, value || {}) }, // hijos nuevos (filtros, carga async)
  unmounted: runCleanup,
}

/**
 * v-lines — revela un titular palabra a palabra con máscara.
 * No cambia el texto ni la tipografía: solo envuelve las palabras.
 */
export const vLines = {
  mounted(el, { value }) {
    const text = el.textContent.trim()
    if (!text || reducedMotion()) return
    const { delay = 0, scroll = false } = value || {}
    el.setAttribute('aria-label', text)
    el.innerHTML = text.split(/\s+/).map((w) =>
      `<span aria-hidden="true" style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em;margin-bottom:-.12em"><span class="mv-w" style="display:inline-block">${w}</span></span>`
    ).join(' ')
    const words = el.querySelectorAll('.mv-w')
    gsap.set(words, { yPercent: 115 })
    const tween = gsap.to(words, {
      yPercent: 0, duration: 1.2, ease: EASE.out, stagger: 0.07, delay, paused: scroll,
    })
    if (scroll) {
      const st = ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => tween.play() })
      addCleanup(el, () => st.kill())
    }
    addCleanup(el, () => tween.kill())
  },
  unmounted: runCleanup,
}

/**
 * v-parallax — desplazamiento suave de una imagen dentro de su contenedor.
 *   v-parallax="{ amount: 12 }"  (porcentaje)
 * El contenedor debe tener overflow:hidden; la imagen se amplía levemente.
 */
export const vParallax = {
  mounted(el, { value }) {
    if (reducedMotion()) return
    const amount = (value && value.amount) || 10
    gsap.set(el, { scale: 1 + amount / 100 * 1.4 })
    const tween = gsap.fromTo(el, { yPercent: -amount }, {
      yPercent: amount, ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
    addCleanup(el, () => { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill() })
  },
  unmounted: runCleanup,
}

/**
 * v-magnetic — el botón se inclina hacia el cursor. Solo con puntero fino.
 */
export const vMagnetic = {
  mounted(el, { value }) {
    if (reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const strength = (value && value.strength) || 0.25
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: EASE.soft })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: EASE.soft })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      xTo((e.clientX - (r.left + r.width / 2)) * strength)
      yTo((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const leave = () => { xTo(0); yTo(0) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    addCleanup(el, () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      gsap.set(el, { clearProps: 'x,y' })
    })
  },
  unmounted: runCleanup,
}

export function registerMotion(app) {
  app.directive('reveal', vReveal)
  app.directive('lines', vLines)
  app.directive('parallax', vParallax)
  app.directive('magnetic', vMagnetic)
}
