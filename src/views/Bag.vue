<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import InfoAdicional from '../components/InfoAdicional.vue'
import { useCart } from '@/js/composables/useCart.js'
import { useUserStore } from '@/js/stores/userLogged.js'
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'
import FragranceMedia from '@/components/FragranceMedia.vue'
import { fragranceImageUrl } from '@/js/utils/fragranceImage.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'
import '@/assets/css/views/Bag.css'

// Composables
const {
  cartItems,
  cartTotal,
  loading,
  error,
  loadCart,
  updateCartItem,
  removeFromCart
} = useCart()

const userStore = useUserStore()

// Estados locales
const isUpdating = ref({}) // Para trackear qué items se están actualizando

// Computed para verificar si el usuario está autenticado
const isAuthenticated = computed(() => userStore.isLoggedIn)

// Computed para contar items
const itemCount = computed(() => cartItems.value.length)

// Primera carga: empieza en true para que el skeleton se vea desde el primer cuadro y nunca
// aparezca "Tu bolsa está vacía" antes de saber qué hay en la bolsa. (No se usa el `loading` de
// useCart como bandera inicial: es global y también deshabilita los botones de agregar en otras vistas.)
const initialLoad = ref(true)

// Skeleton solo mientras no hay productos que mostrar. Si ya hay una lista (p. ej. al
// sumar/restar una cantidad, que vuelve a pedir la bolsa) se conserva en pantalla.
const showSkeleton = computed(() => (initialLoad.value || loading.value) && cartItems.value.length === 0)

// Función para formatear precio
const formatPrice = (price) => {
  const numericPrice = parseFloat(price)
  if (isNaN(numericPrice) || numericPrice < 0) {
    return '$0'
  }

  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(numericPrice)
}

// Función para calcular el total de un item
const calculateItemTotal = (item) => {
  const quantity = parseInt(item.quantity) || 1
  const unitPrice = parseFloat(item.total_price || item.unit_price || item.final_price || item.price) || 0

  // Si item.total_price ya existe, usarlo directamente
  if (item.total_price) {
    return parseFloat(item.total_price)
  }

  // Si no, calcular: precio unitario × cantidad
  return unitPrice * quantity
}

// Función para obtener imagen principal del producto
const getMainImage = (item) => {
  // Estructura del backend (usuario autenticado)
  if (item?.product?.colorImages && item.product.colorImages.length > 0) {
    return `/uploads/products/${item.product.colorImages[0].img}`
  }

  // Estructura de localStorage (usuario invitado)
  if (item?.colorImages) {
    const colorImagesArray = Array.isArray(item.colorImages)
      ? item.colorImages
      : Object.values(item.colorImages)

    if (colorImagesArray.length > 0) {
      // Buscar la imagen del color seleccionado
      const colorImage = colorImagesArray.find(ci => ci.color_id === item.color_id)

      if (colorImage && colorImage.img) {
        return `/uploads/products/${colorImage.img}`
      }

      // Si no se encuentra por color_id, usar la primera imagen disponible
      const firstColorImage = colorImagesArray[0]
      if (firstColorImage && firstColorImage.img) {
        return `/uploads/products/${firstColorImage.img}`
      }
    }
  }

  return '/img/placeholder.jpg'
}

// Función para incrementar cantidad
const incrementQuantity = async (itemId, currentQuantity) => {
  isUpdating.value[itemId] = true

  try {
    const result = await updateCartItem(itemId, currentQuantity + 1)
    if (result.success) {
      mostrarNotificacion('Cantidad actualizada', 1)
    } else {
      mostrarNotificacion(result.message, 0)
    }
  } catch (error) {
    console.error('Error incrementing quantity:', error)
    mostrarNotificacion('Error al actualizar cantidad', 0)
  } finally {
    isUpdating.value[itemId] = false
  }
}

// Función para decrementar cantidad (mínimo 1)
const decrementQuantity = async (itemId, currentQuantity) => {
  if (currentQuantity <= 1) {
    mostrarNotificacion('La cantidad mínima es 1', 0)
    return
  }

  isUpdating.value[itemId] = true

  try {
    const result = await updateCartItem(itemId, currentQuantity - 1)
    if (result.success) {
      mostrarNotificacion('Cantidad actualizada', 1)
    } else {
      mostrarNotificacion(result.message, 0)
    }
  } catch (error) {
    console.error('Error decrementing quantity:', error)
    mostrarNotificacion('Error al actualizar cantidad', 0)
  } finally {
    isUpdating.value[itemId] = false
  }
}

// Función para eliminar item del carrito
const handleRemoveItem = async (itemId) => {
  if (confirm('¿Estás seguro de que quieres eliminar este producto de tu bolsa?')) {
    isUpdating.value[itemId] = true

    try {
      const result = await removeFromCart(itemId)
      if (result.success) {
        mostrarNotificacion('Producto eliminado de tu bolsa', 1)
      } else {
        mostrarNotificacion(result.message, 0)
      }
    } catch (error) {
      console.error('Error removing item:', error)
      mostrarNotificacion('Error al eliminar producto', 0)
    } finally {
      isUpdating.value[itemId] = false
    }
  }
}

// Cargar carrito al montar el componente
onMounted(async () => {
  try {
    await userStore.loadUserFromStorage()
    await loadCart()
  } finally {
    initialLoad.value = false
  }
})
</script>

<template>
  <section class="bagSection">
    <div class="bagContainer">
      <!-- Header con icono de bolsa -->
      <div class="bagHeader">
        <i class="fa-solid fa-bag-shopping headerIcon"></i>
        <h1>Mi Bolsa de Compras</h1>
        <p class="itemCount" v-if="showSkeleton"><SkBlock inline w="6.5rem" h="0.9em" /></p>
        <p class="itemCount" v-else-if="cartItems.length > 0">
          {{ itemCount }} {{ itemCount === 1 ? 'producto' : 'productos' }}
        </p>
      </div>

      <!-- Skeleton: mismas tarjetas, rejilla y resumen que la bolsa real (los textos fijos se dejan tal cual) -->
      <SkRegion v-if="showSkeleton" class="bagContent" label="Cargando tu bolsa">
        <div class="bagGrid" aria-hidden="true">
          <!-- Productos -->
          <div class="bagItems">
            <div v-for="n in 2" :key="n" class="bagItem">
              <div class="itemImage">
                <SkBlock w="100%" h="100%" radius="0" />
              </div>

              <div class="itemInfo">
                <h3 class="itemName"><SkBlock inline w="75%" h="0.8em" strong /></h3>

                <div class="itemVariants">
                  <span class="variantBadge"><SkBlock w="4.5rem" h="0.86rem" /></span>
                </div>

                <div class="itemInspired">
                  <span class="itemInspired__thumb"><SkBlock w="100%" h="100%" radius="0" /></span>
                  <span class="itemInspired__text">
                    <span class="itemInspired__label"><SkBlock inline w="5rem" h="0.8em" /></span>
                    <span class="itemInspired__name"><SkBlock inline w="8rem" h="0.9em" /></span>
                  </span>
                </div>

                <div class="itemPrice">
                  <span class="priceLabel">Precio unitario:</span>
                  <span class="price"><SkBlock inline w="5.5rem" h="0.8em" strong /></span>
                </div>
              </div>

              <div class="itemActions">
                <!-- Control de cantidad: 36 + 50 + 36 px de ancho, 36 px de alto, más el borde -->
                <SkBlock w="124px" h="38px" />

                <div class="itemTotal">
                  <span class="totalLabel">Total:</span>
                  <span class="totalPrice"><SkBlock inline w="6rem" h="0.8em" strong /></span>
                </div>

                <!-- Botón "Eliminar" -->
                <SkBlock w="100%" h="2.3rem" />
              </div>
            </div>
          </div>

          <!-- Resumen -->
          <div class="bagSummary">
            <div class="summaryCard">
              <h3 class="summaryTitle">
                <i class="fa-solid fa-file-invoice"></i>
                Resumen del pedido
              </h3>

              <div class="summaryRow">
                <span>Subtotal <SkBlock inline w="5rem" h="0.8em" /></span>
                <span class="summaryValue"><SkBlock inline w="5.5rem" h="0.8em" strong /></span>
              </div>

              <div class="summaryRow">
                <span>Envío</span>
                <span class="summaryValue free">Calculado en checkout</span>
              </div>

              <div class="summaryDivider"></div>

              <div class="summaryRow total">
                <span>Total</span>
                <span class="summaryValue"><SkBlock inline w="6.5rem" h="0.8em" strong /></span>
              </div>

              <!-- Botón "Proceder al pago" -->
              <SkBlock w="100%" h="2.68rem" radius="2px" strong style="margin-top: 1.5rem;" />

              <div class="continueShopping">
                <i class="fa-solid fa-arrow-left"></i>
                Continuar comprando
              </div>
            </div>

            <!-- Trust badges (texto fijo) -->
            <div class="trustBadges">
              <div class="trustItem">
                <i class="fa-solid fa-shield-halved"></i>
                <span>Compra segura</span>
              </div>
              <div class="trustItem">
                <i class="fa-solid fa-truck-fast"></i>
                <span>Envío rápido</span>
              </div>
              <div class="trustItem">
                <i class="fa-solid fa-rotate-left"></i>
                <span>Devoluciones fáciles</span>
              </div>
            </div>
          </div>
        </div>
      </SkRegion>

      <!-- Error state -->
      <div v-else-if="error" class="errorState">
        <i class="fa-solid fa-exclamation-circle errorIcon"></i>
        <h3>¡Oops! Algo salió mal</h3>
        <p>{{ error }}</p>
        <button @click="loadCart" class="retryButton">
          <i class="fa-solid fa-rotate-right"></i>
          Reintentar
        </button>
      </div>

      <!-- Empty bag -->
      <div v-else-if="cartItems.length === 0" class="emptyBagState">
        <div class="emptyIcon">
          <i class="fa-solid fa-bag-shopping"></i>
        </div>
        <h3>Tu bolsa está vacía</h3>
        <p>Descubre nuestros productos y empieza a llenar tu bolsa</p>
        <RouterLink to="/" class="exploreButton">
          <i class="fa-solid fa-compass"></i>
          Explorar productos
        </RouterLink>
      </div>

      <!-- Bag with items -->
      <div v-else class="bagContent">
        <div class="bagGrid">
          <!-- Items list -->
          <div class="bagItems">
            <div
              v-for="item in cartItems"
              :key="item.id"
              class="bagItem"
              :class="{ 'updating': isUpdating[item.id] }"
            >
              <!-- Producto image -->
              <div class="itemImage">
                <img
                  :src="getMainImage(item)"
                  :alt="item.product?.name || item.name"
                >
              </div>

              <!-- Producto info -->
              <div class="itemInfo">
                <h3 class="itemName">{{ item.product?.name || item.name }}</h3>

                <div class="itemVariants">
                  <span v-if="item.product?.volume || item.volume" class="variantBadge">
                    <i class="fa-solid fa-ruler"></i>
                    Tamaño: {{ item.product?.volume || item.volume }}{{ item.product?.typeSize?.abbreviation || 'ml' }}
                  </span>
                </div>

                <!-- Perfume original en el que se inspira la referencia elegida -->
                <div v-if="item.fragrance?.name || item.fragrance_name" class="itemInspired">
                  <span class="itemInspired__thumb">
                    <FragranceMedia :src="fragranceImageUrl(item.fragrance)" />
                  </span>
                  <span class="itemInspired__text">
                    <span class="itemInspired__label">Inspirado en</span>
                    <span class="itemInspired__name">{{ [item.fragrance?.house?.name, item.fragrance?.name || item.fragrance_name].filter(Boolean).join(' · ') }}</span>
                  </span>
                </div>

                <div class="itemPrice">
                  <span class="priceLabel">Precio unitario:</span>
                  <span class="price">{{ formatPrice(item.unit_price || item.final_price || item.price) }}</span>
                </div>
              </div>

              <!-- Cantidad y acciones -->
              <div class="itemActions">
                <div class="quantityControl">
                  <button
                    class="quantityBtn"
                    @click="decrementQuantity(item.id, item.quantity)"
                    :disabled="item.quantity <= 1 || isUpdating[item.id]"
                    :class="{ 'disabled': item.quantity <= 1 || isUpdating[item.id] }"
                  >
                    <i class="fa-solid fa-minus"></i>
                  </button>

                  <input
                    class="quantityInput"
                    readonly
                    :value="item.quantity"
                  >

                  <button
                    class="quantityBtn"
                    @click="incrementQuantity(item.id, item.quantity)"
                    :disabled="isUpdating[item.id]"
                    :class="{ 'disabled': isUpdating[item.id] }"
                  >
                    <i class="fa-solid fa-plus"></i>
                  </button>
                </div>

                <div class="itemTotal">
                  <span class="totalLabel">Total:</span>
                  <span class="totalPrice">{{ formatPrice(calculateItemTotal(item)) }}</span>
                </div>

                <button
                  class="removeBtn"
                  @click="handleRemoveItem(item.id)"
                  :disabled="isUpdating[item.id]"
                  title="Eliminar de la bolsa"
                >
                  <i class="fa-solid fa-trash-can"></i>
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Summary sidebar -->
          <div class="bagSummary">
            <div class="summaryCard">
              <h3 class="summaryTitle">
                <i class="fa-solid fa-file-invoice"></i>
                Resumen del pedido
              </h3>

              <div class="summaryRow">
                <span>Subtotal ({{ itemCount }} {{ itemCount === 1 ? 'producto' : 'productos' }})</span>
                <span class="summaryValue">{{ formatPrice(cartTotal) }}</span>
              </div>

              <div class="summaryRow">
                <span>Envío</span>
                <span class="summaryValue free">Calculado en checkout</span>
              </div>

              <div class="summaryDivider"></div>

              <div class="summaryRow total">
                <span>Total</span>
                <span class="summaryValue">{{ formatPrice(cartTotal) }}</span>
              </div>

              <RouterLink class="checkoutBtn" to="/checkouts">
                <i class="fa-solid fa-lock"></i>
                Proceder al pago
              </RouterLink>

              <RouterLink to="/" class="continueShopping">
                <i class="fa-solid fa-arrow-left"></i>
                Continuar comprando
              </RouterLink>
            </div>

            <!-- Trust badges -->
            <div class="trustBadges">
              <div class="trustItem">
                <i class="fa-solid fa-shield-halved"></i>
                <span>Compra segura</span>
              </div>
              <div class="trustItem">
                <i class="fa-solid fa-truck-fast"></i>
                <span>Envío rápido</span>
              </div>
              <div class="trustItem">
                <i class="fa-solid fa-rotate-left"></i>
                <span>Devoluciones fáciles</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  <InfoAdicional></InfoAdicional>
</template>
