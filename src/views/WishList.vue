<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useFavorites } from '@/js/composables/useFavorites.js'
import { useCart } from '@/js/composables/useCart.js'
import { useUserStore } from '@/js/stores/userLogged.js'
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

/**
 * WishList.vue - Tienda de Perfumes
 *
 * Muestra favoritos: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

// Composables
const { loading: favLoading, error: favError, getFavorites, removeFavoriteById } = useFavorites()
const { loading: cartLoading, addToCart } = useCart()
const userStore = useUserStore()

// Estado reactivo
const favorites = ref([])
const loading = ref(true)
const error = ref(null)

// Computed para verificar si el usuario está autenticado
const isAuthenticated = computed(() => userStore.isLoggedIn)

// Función para cargar favoritos
const loadFavorites = async () => {
  try {
    loading.value = true
    error.value = null

    console.log('🔄 [WISHLIST] Iniciando carga de favoritos...', {
      isAuthenticated: isAuthenticated.value,
      hasToken: !!localStorage.getItem('token')
    });

    const favoritesData = await getFavorites()
    console.log('📦 [WISHLIST] Datos recibidos de getFavorites:', favoritesData);

    favorites.value = favoritesData || []
    console.log('✅ [WISHLIST] Favoritos asignados:', favorites.value.length);

  } catch (err) {
    console.error('❌ [WISHLIST] Error loading favorites:', err)
    error.value = 'Error al cargar la lista de favoritos'
  } finally {
    loading.value = false
  }
}

// Función para obtener imagen principal del producto
const getMainImage = (favorite) => {
  // Estructura del backend (usuario autenticado) - nuevo modelo
  if (favorite?.product?.main_image) {
    return `/uploads/products/${favorite.product.main_image}`
  }

  // Estructura de localStorage (usuario invitado)
  if (favorite?.image) {
    return `/uploads/products/${favorite.image}`
  }

  return '/img/placeholder.jpg'
}

// Función para obtener nombre del producto
const getProductName = (favorite) => {
  if (favorite?.product?.name) {
    return favorite.product.name
  }
  return favorite?.product_name || 'Producto'
}

// Función para obtener nombre de la fragancia
const getFragranceName = (favorite) => {
  if (favorite?.fragrance?.name) {
    return favorite.fragrance.name
  }
  return favorite?.fragrance_name || ''
}

// Función para obtener nombre de la casa
const getHouseName = (favorite) => {
  if (favorite?.fragrance?.house?.name) {
    return favorite.fragrance.house.name
  }
  return favorite?.house_name || ''
}

// Función para obtener el precio
const getPrice = (favorite) => {
  if (favorite?.product?.price) {
    return parseFloat(favorite.product.price)
  }
  return parseFloat(favorite?.price) || 0
}

// Función para obtener el precio final (con descuento)
const getFinalPrice = (favorite) => {
  if (favorite?.product?.final_price) {
    return parseFloat(favorite.product.final_price)
  }
  if (favorite?.final_price) {
    return parseFloat(favorite.final_price)
  }
  return getPrice(favorite)
}

// Función para obtener descuento
const getDiscount = (favorite) => {
  if (favorite?.product?.discount_percentage) {
    return parseFloat(favorite.product.discount_percentage)
  }
  return 0
}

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

// Función para remover de favoritos
const handleRemoveFromFavorites = async (favorite) => {
  try {
    let success = false

    if (favorite.id) {
      // Usuario autenticado - eliminar por ID del favorito
      success = await removeFavoriteById(favorite.id)
    } else {
      // Usuario invitado - remover del array local
      favorites.value = favorites.value.filter(f => f.key !== favorite.key)
      // Actualizar localStorage
      const FAVORITES_STORAGE_KEY = 'guest_favorites'
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites.value))
      success = true
    }

    if (success) {
      // Remover de la lista local si es usuario autenticado
      if (favorite.id) {
        favorites.value = favorites.value.filter(f => f.id !== favorite.id)
      }
      mostrarNotificacion('Producto eliminado de favoritos', 1)
    } else {
      mostrarNotificacion('Error al eliminar de favoritos', 0)
    }
  } catch (error) {
    console.error('Error removing from favorites:', error)
    mostrarNotificacion('Error al eliminar de favoritos', 0)
  }
}

// Función para agregar al carrito
const handleAddToCart = async (favorite) => {
  try {
    const productId = favorite.product?.id || favorite.product_id
    const fragranceId = favorite.fragrance?.id || favorite.fragrance_id

    if (!productId || !fragranceId) {
      mostrarNotificacion('Error: datos del producto incompletos', 0)
      return
    }

    const cartData = {
      product_id: productId,
      fragrance_id: fragranceId,
      quantity: 1,
      // Datos adicionales para localStorage (invitados)
      product: favorite.product || {
        id: productId,
        name: favorite.product_name,
        main_image: favorite.image
      },
      fragrance: favorite.fragrance || {
        id: fragranceId,
        name: favorite.fragrance_name,
        house: { name: favorite.house_name }
      },
      price: getPrice(favorite),
      final_price: getFinalPrice(favorite)
    }

    console.log('🛒 Datos del carrito enviados desde WishList:', cartData)

    const result = await addToCart(cartData)

    console.log('🛒 Respuesta del servidor:', result)

    if (result.success) {
      mostrarNotificacion(result.message, 1)
    } else {
      mostrarNotificacion(result.message, 0)
    }
  } catch (error) {
    console.error('Error adding to cart:', error)
    mostrarNotificacion('Error al agregar al carrito', 0)
  }
}

// Cargar favoritos al montar el componente
onMounted(async () => {
  await userStore.loadUserFromStorage()
  await loadFavorites()
})
</script>

<template>
  <section class="contenedorGeneralDeseos">
    <div class="contenedorDeseos">
      <!-- Header con icono -->
      <div class="wishListHeader">
        <i class="fa-solid fa-heart headerIcon"></i>
        <h1>Mis Favoritos</h1>
        <!-- Esqueleto del contador (reserva su línea) -->
        <SkRegion v-if="loading" tag="p" class="itemCount" label="">
          <SkBlock inline w="6rem" h="0.8em" />
        </SkRegion>
        <p class="itemCount" v-else-if="favorites.length > 0">
          {{ favorites.length }} {{ favorites.length === 1 ? 'producto' : 'productos' }}
        </p>
      </div>

      <!-- Loading state: esqueleto con la misma rejilla y tarjetas que los favoritos -->
      <SkRegion v-if="loading" class="contenedorDeProductosLista" label="Cargando tus favoritos">
        <div v-for="n in 4" :key="n" class="cajaProductoDeseo sk-fav">
          <div class="productImageLink">
            <!-- En línea y sobre la línea base, como la <img> real (así queda el mismo alto) -->
            <SkBlock ratio="3 / 4" radius="0" inline style="vertical-align: baseline;" />
          </div>

          <div class="bloqueInformacionProductoLista">
            <div class="productInfo">
              <p class="nameProduct">
                <span style="display: block;"><SkBlock inline w="80%" h="0.8em" /></span>
              </p>

              <div class="variantInfo">
                <span class="variantLabel"><SkBlock inline w="55%" h="0.8em" /></span>
                <span class="variantLabel"><SkBlock inline w="70%" h="0.8em" /></span>
              </div>

              <div class="priceContainer">
                <p class="priceProduct"><SkBlock inline w="5.5rem" h="0.8em" strong /></p>
              </div>
            </div>

            <!-- Botón "Agregar al carrito" -->
            <div class="sk-fav__btn">
              <SkBlock w="100%" h="2.68rem" radius="2px" strong />
            </div>
          </div>
        </div>
      </SkRegion>

      <!-- Error state -->
      <div v-else-if="error" class="errorState">
        <i class="fas fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button @click="loadFavorites" class="retryButton">Reintentar</button>
      </div>

      <!-- Empty state -->
      <div v-else-if="favorites.length === 0" class="emptyState">
        <div class="emptyIcon">
          <i class="fas fa-heart"></i>
        </div>
        <h3>Tu lista de favoritos está vacía</h3>
        <p>Explora nuestros productos y agrega tus favoritos para verlos aquí</p>
        <RouterLink to="/" class="exploreButton">
          <i class="fa-solid fa-compass"></i>
          Explorar productos
        </RouterLink>
      </div>

      <!-- Lista de productos favoritos -->
      <div v-else class="contenedorDeProductosLista">
        <div
          v-for="favorite in favorites"
          :key="favorite.id || favorite.key"
          class="cajaProductoDeseo"
        >
          <!-- Botón eliminar -->
          <button
            class="equisProductList"
            @click="handleRemoveFromFavorites(favorite)"
            title="Eliminar de favoritos"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>

          <!-- Imagen del producto -->
          <RouterLink
            :to="`/products/${favorite.product?.id || favorite.product_id}`"
            class="productImageLink"
          >
            <img :src="getMainImage(favorite)" :alt="getProductName(favorite)">
          </RouterLink>

          <div class="bloqueInformacionProductoLista">
            <!-- Información del producto -->
            <RouterLink
              :to="`/products/${favorite.product?.id || favorite.product_id}`"
              class="productInfo"
            >
              <p class="nameProduct">{{ getProductName(favorite) }}</p>

              <!-- Casa y Referencia -->
              <div class="variantInfo" v-if="getHouseName(favorite) || getFragranceName(favorite)">
                <span class="variantLabel" v-if="getHouseName(favorite)">
                  <strong>Casa:</strong> {{ getHouseName(favorite) }}
                </span>
                <span class="variantLabel" v-if="getFragranceName(favorite)">
                  <strong>Referencia:</strong> {{ getFragranceName(favorite) }}
                </span>
              </div>

              <div class="priceContainer">
                <!-- Precio original tachado si hay descuento -->
                <p
                  v-if="getDiscount(favorite) > 0"
                  class="priceProduct original-price"
                >
                  {{ formatPrice(getPrice(favorite)) }}
                </p>
                <!-- Precio final -->
                <p class="priceProduct" :class="{ 'discounted': getDiscount(favorite) > 0 }">
                  {{ formatPrice(getFinalPrice(favorite)) }}
                </p>
                <!-- Badge de descuento -->
                <span v-if="getDiscount(favorite) > 0" class="discount-badge">
                  -{{ Math.floor(getDiscount(favorite)) }}%
                </span>
              </div>
            </RouterLink>

            <!-- Botón agregar al carrito -->
            <button
              class="btnAddToCartList"
              :disabled="cartLoading"
              @click="handleAddToCart(favorite)"
            >
              <span v-if="cartLoading">
                <i class="fas fa-spinner fa-spin"></i>
                Agregando...
              </span>
              <span v-else>
                <i class="fas fa-shopping-cart"></i>
                Agregar al carrito
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.variantInfo {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
}

.variantLabel {
  font-size: 0.85rem;
  color: #666;
}

/* Esqueleto: una fila de tarjetas como mucho (2 hasta 1023px, 3 hasta 1535px, 4 desde ahí) */
.sk-fav:nth-of-type(n + 3) {
  display: none;
}

.sk-fav__btn {
  margin-top: 0.5rem;
}

@media screen and (min-width: 1024px) {
  .sk-fav:nth-of-type(3) {
    display: flex;
  }
}

@media screen and (min-width: 1536px) {
  .sk-fav:nth-of-type(4) {
    display: flex;
  }
}
</style>
