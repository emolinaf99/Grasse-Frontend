<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import InfoAdicional from '../components/InfoAdicional.vue'
import { useCart } from '@/js/composables/useCart.js'
import { useUserStore } from '@/js/stores/userLogged.js'
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'

/**
 * Cart.vue - Tienda de Perfumes
 *
 * Muestra: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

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

// Función para obtener imagen principal del producto
const getMainImage = (item) => {
  // Estructura del backend (usuario autenticado) - nuevo modelo
  if (item?.product?.main_image) {
    return `/uploads/products/${item.product.main_image}`
  }

  // Estructura de localStorage (usuario invitado) - nuevo modelo
  if (item?.product && typeof item.product === 'object' && item.product.main_image) {
    return `/uploads/products/${item.product.main_image}`
  }

  return '/img/placeholder.jpg'
}

// Función para obtener nombre del producto
const getProductName = (item) => {
  if (item?.product?.name) {
    return item.product.name
  }
  return item?.name || 'Producto'
}

// Función para obtener nombre de la fragancia
const getFragranceName = (item) => {
  if (item?.fragrance?.name) {
    return item.fragrance.name
  }
  return item?.fragrance_name || ''
}

// Función para obtener nombre de la casa
const getHouseName = (item) => {
  if (item?.fragrance?.house?.name) {
    return item.fragrance.house.name
  }
  if (item?.house_name) {
    return item.house_name
  }
  return ''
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
  if (confirm('¿Estás seguro de que quieres eliminar este producto del carrito?')) {
    isUpdating.value[itemId] = true

    try {
      const result = await removeFromCart(itemId)
      if (result.success) {
        mostrarNotificacion('Producto eliminado del carrito', 1)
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
  await userStore.loadUserFromStorage()
  await loadCart()
})
</script>

<template>
  <section class="sectionBolsaDeCompras">
    <div class="contenedorBolsaDeCompras">
      <h4>BOLSA DE COMPRAS</h4>

      <!-- Loading state -->
      <div v-if="loading" class="loadingState">
        <div class="spinner"></div>
        <p>Cargando tu carrito...</p>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="errorState">
        <i class="fas fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button @click="loadCart" class="retryButton">Reintentar</button>
      </div>

      <!-- Empty cart -->
      <div v-else-if="cartItems.length === 0" class="emptyCartState">
        <div class="emptyIcon">
          <i class="fas fa-shopping-cart"></i>
        </div>
        <h3>Tu carrito está vacío</h3>
        <p>Agrega productos a tu carrito para verlos aquí</p>
        <RouterLink to="/" class="exploreButton">Explorar productos</RouterLink>
      </div>

      <!-- Cart with items -->
      <div v-else class="cartWidth">
        <!-- Header -->

        <div class="sectionProdsCart">
          <div class="productBoxCart" id="encabezadoCart">
            <div style=" width: 80px"></div>
            <div class="infoProdCartBlock">
              <div class="prodCartColumn">
                <p class="nameProdCart">Producto</p>
              </div>

              <div class="infoProdCart">
                <div class="cantidadProductosBlock" id="cantProdColumn">
                  <p class="precioProdCart">Cantidad</p>
                </div>
                <p class="precioProdCart precioProd">Precio</p>
                <p class="precioProdCart totalProd">Total</p>
                <div class="equisProdCart"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Cart Items -->
        <div class="sectionProdsCart" id="cajaDeProductos">
          <div
            v-for="item in cartItems"
            :key="item.id"
            class="productBoxCart"
            :class="{ 'updating': isUpdating[item.id] }"
          >
            <img
              :src="getMainImage(item)"
              :alt="getProductName(item)"
            >
            <div class="infoProdCartBlock">
              <div class="prodCartColumn">
                <p class="nameProdCart">{{ getProductName(item) }}</p>
                <div class="variantInfo" style="margin-top: 0.5rem">
                  <span class="variantLabel" v-if="getHouseName(item)">
                    <strong>Casa:</strong> {{ getHouseName(item) }}
                  </span>
                </div>
                <div class="variantInfo" v-if="getFragranceName(item)">
                  <span class="variantLabel">
                    <strong>Referencia:</strong> {{ getFragranceName(item) }}
                  </span>
                </div>
              </div>

              <div class="infoProdCart">
                <div class="cantidadProductosBlock">
                  <div
                    class="minusCant"
                    @click="decrementQuantity(item.id, item.quantity)"
                    :class="{ 'disabled': item.quantity <= 1 || isUpdating[item.id] }"
                  >
                    <i class="fa-solid fa-minus"></i>
                  </div>
                  <input
                    class="cantProd"
                    readonly
                    :value="item.quantity"
                  >
                  <div
                    class="plusCant"
                    @click="incrementQuantity(item.id, item.quantity)"
                    :class="{ 'disabled': isUpdating[item.id] }"
                  >
                    <i class="fa-solid fa-plus"></i>
                  </div>
                </div>
                <p class="precioProdCart precioProd">{{ formatPrice(item.unit_price || item.final_price || item.price) }}</p>
                <p class="precioProdCart totalProd">{{ formatPrice(item.total_price || (item.unit_price || item.final_price || item.price) * item.quantity) }}</p>
                <i
                  class="fa-solid fa-xmark equisProdCart"
                  @click="handleRemoveItem(item.id)"
                  :class="{ 'disabled': isUpdating[item.id] }"
                  title="Eliminar producto"
                ></i>
              </div>
            </div>
          </div>
        </div>

        <!-- Subtotal -->
        <div class="sectionProdsCart" id="subtotalSection">
          <div class="subtotalBlock">
            Subtotal <span class="subtotal">{{ formatPrice(cartTotal) }}</span>
          </div>
          <RouterLink class="btnComprar" to="/checkouts">
            <div>Comprar</div>
          </RouterLink>
        </div>
      </div>
    </div>
  </section>
  <InfoAdicional></InfoAdicional>
</template>

<style scoped>
.variantInfo {
  margin-top: 0.25rem;
}

.variantLabel {
  font-size: 0.85rem;
  color: #666;
}
</style>
