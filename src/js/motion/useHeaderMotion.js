// El header fijo se oculta al bajar y reaparece al subir.
// Respeta el menú abierto y prefers-reduced-motion.
import { onMounted, onBeforeUnmount } from 'vue'
import { gsap, reducedMotion, EASE } from './gsap.js'

export function useHeaderMotion(selector = '#app > header') {
  let last = 0, hidden = false, el = null
  const onScroll = () => {
    const y = window.scrollY
    const menuOpen = document.querySelector('.site-home.activeMain')
    const shouldHide = y > last && y > 240 && !menuOpen
    if (shouldHide !== hidden && Math.abs(y - last) > 4) {
      hidden = shouldHide
      gsap.to(el, { yPercent: hidden ? -100 : 0, duration: 0.7, ease: EASE.out, overwrite: true })
    }
    last = y
  }
  onMounted(() => {
    el = document.querySelector(selector)
    if (!el || reducedMotion()) return
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    if (el) gsap.set(el, { clearProps: 'transform' })
  })
}
