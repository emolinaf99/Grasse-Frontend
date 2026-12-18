// Punto único de registro de GSAP: evita registrar plugins varias veces
// y centraliza el respeto a prefers-reduced-motion.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Curvas del sistema de movimiento
export const EASE = { out: 'expo.out', soft: 'power3.out', inOut: 'expo.inOut' }

export { gsap, ScrollTrigger }
