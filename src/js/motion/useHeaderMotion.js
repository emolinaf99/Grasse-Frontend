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
      gsap.to(el, {
        yPercent: hidden ? -100 : 0,
        duration: 0.7,
        ease: EASE.out,
        overwrite: true,
        // Con el header visible no puede quedar ningun transform: un ancestro con
        // transform vuelve relativos a el los elementos fixed de adentro (el menu
        // lateral y su fondo oscuro) y se miden contra el header, no contra la pantalla.
        onComplete: () => { if (!hidden) gsap.set(el, { clearProps: 'transform' }) }
      })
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
