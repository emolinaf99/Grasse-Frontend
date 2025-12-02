# Cómo usar el Product360Viewer

## 📦 Componente creado
`/src/components/Product360Viewer.vue`

---

## 🎯 Ejemplo de uso

### Opción A: En una vista (ej: FragranceDetail.vue)

```vue
<script setup>
import Product360Viewer from '@/components/Product360Viewer.vue'

// Tu código existente...
const selectedFragrance = ref(null)
</script>

<template>
  <div class="product-detail">

    <!-- Reemplaza el slider de imágenes normal por el visor 360° -->
    <Product360Viewer
      v-if="selectedFragrance?.main_image"
      :image-url="`/uploads/fragrances/${selectedFragrance.main_image}`"
      :auto-rotate="true"
      :rotation-speed="20"
      :enable-drag="true"
    />

    <!-- O úsalo junto al slider normal -->
    <div class="image-section">
      <!-- Slider normal de imágenes -->
      <div class="image-slider">
        <!-- Tu slider existente -->
      </div>

      <!-- Visor 360° adicional -->
      <div class="viewer-360">
        <h4>Vista 360°</h4>
        <Product360Viewer
          :image-url="`/uploads/fragrances/${selectedFragrance.main_image}`"
          :auto-rotate="true"
        />
      </div>
    </div>

  </div>
</template>
```

---

### Opción B: Como modal/lightbox

```vue
<script setup>
import { ref } from 'vue'
import Product360Viewer from '@/components/Product360Viewer.vue'

const show360Modal = ref(false)
const currentImage = ref('')

const open360View = (imageUrl) => {
  currentImage.value = imageUrl
  show360Modal.value = true
}
</script>

<template>
  <!-- Botón para abrir vista 360° -->
  <button @click="open360View(product.image)" class="btn-360">
    <i class="fas fa-sync-alt"></i>
    Ver en 360°
  </button>

  <!-- Modal con visor 360° -->
  <div v-if="show360Modal" class="modal-360" @click="show360Modal = false">
    <div class="modal-content" @click.stop>
      <button @click="show360Modal = false" class="close-btn">
        <i class="fas fa-times"></i>
      </button>
      <Product360Viewer
        :image-url="currentImage"
        :auto-rotate="true"
        :rotation-speed="15"
      />
    </div>
  </div>
</template>

<style scoped>
.modal-360 {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-content {
  position: relative;
  width: 90%;
  max-width: 800px;
  padding: 2rem;
  background: white;
  border-radius: 4px;
}

.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 40px;
  height: 40px;
  background: #2C2C2C;
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.2s;
  z-index: 10;
}

.close-btn:hover {
  opacity: 0.8;
}

.btn-360 {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: white;
  border: 1px solid #E8E8E8;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 0.8125rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.btn-360:hover {
  border-color: #2C2C2C;
  background: #FAFAFA;
}
</style>
```

---

## ⚙️ Propiedades del componente

| Prop | Tipo | Default | Descripción |
|------|------|---------|-------------|
| `imageUrl` | String | **requerido** | URL de la imagen del producto |
| `autoRotate` | Boolean | `true` | Rotación automática activada |
| `rotationSpeed` | Number | `20` | Segundos para una rotación completa |
| `enableDrag` | Boolean | `true` | Permitir arrastrar para rotar |

---

## 🎨 Personalización

Puedes modificar el componente editando:
`/src/components/Product360Viewer.vue`

### Cambiar velocidad de rotación:
```vue
<Product360Viewer
  :rotation-speed="10"  <!-- Más rápido -->
/>
```

### Desactivar rotación automática:
```vue
<Product360Viewer
  :auto-rotate="false"
  :enable-drag="true"  <!-- Solo rotar con drag -->
/>
```

### Solo controles (sin drag):
```vue
<Product360Viewer
  :auto-rotate="false"
  :enable-drag="false"
/>
```

---

## 📁 Preparar tus imágenes

### 1. Toma una foto del producto
- Fondo blanco o neutral
- Producto centrado
- Buena iluminación

### 2. Remueve el fondo
- Usa: https://remove.bg
- O Photoshop (Magic Wand + Delete)
- Guarda como PNG (transparente)

### 3. Optimiza la imagen
- Tamaño recomendado: 800x800px - 1200x1200px
- Peso: menos de 500KB
- Herramienta: https://tinypng.com

### 4. Sube al servidor
```bash
/backend/public/uploads/fragrances/perfume-360.png
```

---

## 🚀 Ejemplo completo en HomeView

```vue
<script setup>
import Product360Viewer from '@/components/Product360Viewer.vue'
</script>

<template>
  <section class="featured-product">
    <div class="container">
      <h2>Descubre nuestra fragancia estrella</h2>

      <div class="product-showcase">
        <Product360Viewer
          image-url="/uploads/fragrances/chanel-no5.png"
          :auto-rotate="true"
          :rotation-speed="25"
        />

        <div class="product-info">
          <h3>Chanel Nº5</h3>
          <p>Una fragancia icónica...</p>
          <button class="btn-primary">Ver detalles</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.product-showcase {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  align-items: center;
}

@media (max-width: 768px) {
  .product-showcase {
    grid-template-columns: 1fr;
  }
}
</style>
```

---

## ✨ Características incluidas

✅ Rotación automática suave
✅ Drag para rotar manualmente (desktop y móvil)
✅ Controles con flechas
✅ Indicador "Arrastra para rotar"
✅ Pausa automática al interactuar
✅ Diseño minimalista Grasse
✅ Responsive (mobile y desktop)
✅ Respeta `prefers-reduced-motion`
✅ Accesibilidad con ARIA labels

---

## 🎯 Tips de uso

1. **Para productos simétricos** (como perfumes cilíndricos):
   - Este componente es perfecto
   - Se ve elegante y profesional

2. **Para destacar un producto**:
   - Úsalo en la home page
   - O en banners promocionales

3. **En detalles de producto**:
   - Agrégalo como pestaña adicional
   - O junto al slider de imágenes

4. **Performance**:
   - Optimiza las imágenes antes de subirlas
   - Usa lazy loading si tienes muchos viewers en una página

---

¿Necesitas ayuda para integrarlo en alguna vista específica?
