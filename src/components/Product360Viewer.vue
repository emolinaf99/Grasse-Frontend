<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  imageUrl: {
    type: String,
    required: true
  },
  // OPCIÓN 1 (RECOMENDADA): Sin auto-rotate por defecto - solo interactivo
  autoRotate: {
    type: Boolean,
    default: false // Cambiado a false para aspecto más profesional
  },
  rotationSpeed: {
    type: Number,
    default: 30 // Más lento y suave
  },
  enableDrag: {
    type: Boolean,
    default: true
  },
  // Nuevas opciones para comportamiento profesional
  initialRotation: {
    type: Boolean,
    default: false // Una rotación inicial suave al cargar
  },
  hoverRotate: {
    type: Boolean,
    default: false // Rotar solo en hover
  }
})

const container = ref(null)
const rotation = ref(0)
const isDragging = ref(false)
const startX = ref(0)
const startRotation = ref(0)
const autoRotateInterval = ref(null)
const isHovering = ref(false)
const hasInteracted = ref(false)

// OPCIÓN 2: Rotación inicial suave (una sola vez)
const doInitialRotation = () => {
  if (!props.initialRotation) return

  let currentRotation = 0
  const targetRotation = 360
  const duration = 4000 // 4 segundos para una vuelta completa
  const startTime = Date.now()

  const animate = () => {
    const elapsed = Date.now() - startTime
    const progress = Math.min(elapsed / duration, 1)

    // Easing suave (ease-out)
    const eased = 1 - Math.pow(1 - progress, 3)
    currentRotation = targetRotation * eased
    rotation.value = currentRotation

    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }

  requestAnimationFrame(animate)
}

// OPCIÓN 3: Rotación en hover
const startHoverRotate = () => {
  if (!props.hoverRotate || !isHovering.value) return

  autoRotateInterval.value = setInterval(() => {
    if (isHovering.value && !isDragging.value) {
      rotation.value += 360 / (props.rotationSpeed * 60)
    }
  }, 1000 / 60)
}

const stopHoverRotate = () => {
  if (autoRotateInterval.value) {
    clearInterval(autoRotateInterval.value)
    autoRotateInterval.value = null
  }
}

const handleMouseEnter = () => {
  isHovering.value = true
  if (props.hoverRotate && !hasInteracted.value) {
    startHoverRotate()
  }
}

const handleMouseLeave = () => {
  isHovering.value = false
  stopHoverRotate()
}

// Iniciar rotación automática continua
const startAutoRotate = () => {
  if (!props.autoRotate) return

  autoRotateInterval.value = setInterval(() => {
    if (!isDragging.value && !hasInteracted.value) {
      rotation.value += 360 / (props.rotationSpeed * 60)
    }
  }, 1000 / 60)
}

// Detener rotación automática
const stopAutoRotate = () => {
  if (autoRotateInterval.value) {
    clearInterval(autoRotateInterval.value)
    autoRotateInterval.value = null
  }
  stopHoverRotate()
}

// Eventos de drag
const handleMouseDown = (e) => {
  if (!props.enableDrag) return
  isDragging.value = true
  hasInteracted.value = true // Marcar que el usuario ha interactuado
  startX.value = e.clientX
  startRotation.value = rotation.value
  stopAutoRotate()
}

const handleMouseMove = (e) => {
  if (!isDragging.value) return
  const deltaX = e.clientX - startX.value
  rotation.value = startRotation.value + (deltaX * 0.5)
}

const handleMouseUp = () => {
  isDragging.value = false
  // No reanudar auto-rotate si el usuario ya interactuó
  if (props.autoRotate && !hasInteracted.value) {
    setTimeout(() => startAutoRotate(), 2000)
  }
}

// Touch events para móviles
const handleTouchStart = (e) => {
  if (!props.enableDrag) return
  isDragging.value = true
  hasInteracted.value = true // Marcar interacción
  startX.value = e.touches[0].clientX
  startRotation.value = rotation.value
  stopAutoRotate()
}

const handleTouchMove = (e) => {
  if (!isDragging.value) return
  const deltaX = e.touches[0].clientX - startX.value
  rotation.value = startRotation.value + (deltaX * 0.5)
}

const handleTouchEnd = () => {
  isDragging.value = false
  if (props.autoRotate && !hasInteracted.value) {
    setTimeout(() => startAutoRotate(), 2000)
  }
}

onMounted(() => {
  // OPCIÓN 1 (RECOMENDADA): Sin rotación automática - solo interactivo
  // No inicia nada automáticamente, espera a que el usuario interactúe

  // OPCIÓN 2: Rotación inicial suave (descomentar para activar)
  // setTimeout(() => doInitialRotation(), 500)

  // OPCIÓN 3: Auto-rotate continuo (descomentar para activar)
  // startAutoRotate()

  // Event listeners globales
  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
  document.addEventListener('touchmove', handleTouchMove)
  document.addEventListener('touchend', handleTouchEnd)
})

onUnmounted(() => {
  stopAutoRotate()
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
  document.removeEventListener('touchmove', handleTouchMove)
  document.removeEventListener('touchend', handleTouchEnd)
})
</script>

<template>
  <div class="product-360-container">
    <div
      ref="container"
      class="product-360-viewer"
      :class="{ 'is-dragging': isDragging, 'is-hovering': isHovering }"
      @mousedown="handleMouseDown"
      @touchstart="handleTouchStart"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    >
      <div
        class="product-image-wrapper"
        :style="{ transform: `perspective(1000px) rotateY(${rotation}deg)` }"
      >
        <img
          :src="imageUrl"
          :alt="'Producto 360°'"
          draggable="false"
        >
      </div>

      <!-- Indicador de interacción -->
      <div class="interaction-hint" v-if="enableDrag && !isDragging">
        <i class="fas fa-hand-pointer"></i>
        <span>Arrastra para rotar</span>
      </div>
    </div>

    <!-- Controles opcionales -->
    <div class="viewer-controls">
      <button
        @click="rotation -= 90"
        class="control-btn"
        aria-label="Rotar izquierda"
      >
        <i class="fas fa-chevron-left"></i>
      </button>
      <button
        @click="rotation += 90"
        class="control-btn"
        aria-label="Rotar derecha"
      >
        <i class="fas fa-chevron-right"></i>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Product 360° Viewer - Grasse Elegant Design */

.product-360-container {
  /* Paleta minimalista */
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;

  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  position: relative;
}

.product-360-viewer {
  width: 100%;
  aspect-ratio: 1;
  background: var(--color-white);
  border-radius: 4px;
  border: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  cursor: grab;
  position: relative;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  transition: all 0.3s ease;
}

/* Efecto hover profesional */
.product-360-viewer.is-hovering {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border-color: var(--color-accent);
}

.product-360-viewer.is-dragging {
  cursor: grabbing;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}

.product-image-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  transform-style: preserve-3d;
  transition: transform 0.1s linear;
}

.product-360-viewer.is-dragging .product-image-wrapper {
  transition: none;
}

.product-image-wrapper img {
  max-width: 80%;
  max-height: 80%;
  object-fit: contain;
  user-select: none;
  pointer-events: none;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.08));
}

/* Indicador de interacción */
.interaction-hint {
  position: absolute;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: rgba(44, 44, 44, 0.9);
  color: var(--color-white);
  border-radius: 50px;
  font-size: 0.75rem;
  font-weight: 300;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  opacity: 0;
  animation: fadeInOut 3s ease-in-out infinite;
  pointer-events: none;
}

.interaction-hint i {
  font-size: 0.875rem;
}

@keyframes fadeInOut {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}

/* Controles de rotación */
.viewer-controls {
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

.control-btn {
  width: 44px;
  height: 44px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  color: var(--color-medium);
}

.control-btn:hover {
  border-color: var(--color-dark);
  color: var(--color-dark);
  background: var(--color-bg);
}

.control-btn:active {
  transform: scale(0.95);
}

.control-btn i {
  font-size: 1rem;
}

/* Responsive */
@media screen and (max-width: 768px) {
  .interaction-hint {
    font-size: 0.6875rem;
    padding: 0.375rem 0.875rem;
  }

  .control-btn {
    width: 40px;
    height: 40px;
  }
}

/* Accesibilidad */
@media (prefers-reduced-motion: reduce) {
  .product-image-wrapper {
    transition: none;
  }

  .interaction-hint {
    animation: none;
    opacity: 0.7;
  }
}
</style>
