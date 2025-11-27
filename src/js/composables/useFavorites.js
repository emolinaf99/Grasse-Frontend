import { ref } from 'vue'
import { useApi } from './useFetch.js'

/**
 * Composable useFavorites - Tienda de Perfumes
 *
 * Los favoritos guardan: Producto base + Referencia elegida
 * Ejemplo: "Perfume 100ml Masculino" + "Sauvage (Dior)"
 */

const FAVORITES_STORAGE_KEY = 'guest_favorites';

// Helper: Verificar si el usuario está autenticado
const isAuthenticated = () => {
  const authToken = localStorage.getItem('authToken');
  const user = localStorage.getItem('user');
  return !!(authToken && user);
};

// Helper: Cargar favoritos desde localStorage
const loadFavoritesFromLocalStorage = () => {
  try {
    const savedFavorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return savedFavorites ? JSON.parse(savedFavorites) : [];
  } catch (err) {
    console.error('Error loading favorites from localStorage:', err);
    return [];
  }
};

// Helper: Guardar favoritos en localStorage
const saveFavoritesToLocalStorage = (favorites) => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch (err) {
    console.error('Error saving favorites to localStorage:', err);
  }
};

// Helper: Crear clave única para producto + fragancia
const createFavoriteKey = (productId, fragranceId) => {
  return `${productId}_${fragranceId}`;
};

export function useFavorites() {
  const loading = ref(false)
  const error = ref(null)

  /**
   * Verificar si un producto + fragancia está en favoritos
   * @param {number} productId - ID del producto
   * @param {number} fragranceId - ID de la fragancia
   */
  const isFavorite = async (productId, fragranceId) => {
    loading.value = true
    error.value = null

    try {
      if (isAuthenticated()) {
        // Usuario autenticado - verificar en backend
        const { data, error: fetchError } = await useApi(`/api/favorites/check/${productId}/${fragranceId}`, 'GET')

        if (fetchError.value) {
          // Si es error 401 o 403, cambiar a modo invitado
          if (fetchError.value.includes('401') || fetchError.value.includes('403')) {
            console.log('Usuario no autenticado, verificando en localStorage')
            const localFavorites = loadFavoritesFromLocalStorage();
            const key = createFavoriteKey(productId, fragranceId);
            return localFavorites.some(fav => fav.key === key);
          }
          error.value = fetchError.value
          return false
        }

        return data.value?.success && data.value?.data?.is_favorite
      } else {
        // Usuario invitado - verificar en localStorage
        const localFavorites = loadFavoritesFromLocalStorage();
        const key = createFavoriteKey(productId, fragranceId);
        return localFavorites.some(fav => fav.key === key);
      }
    } catch (err) {
      error.value = err.message
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Agregar a favoritos
   * @param {number} productId - ID del producto
   * @param {number} fragranceId - ID de la fragancia
   * @param {Object} productData - Datos adicionales del producto (para localStorage)
   */
  const addToFavorites = async (productId, fragranceId, productData = {}) => {
    loading.value = true
    error.value = null

    try {
      if (isAuthenticated()) {
        // Usuario autenticado - agregar al backend
        const { data, error: fetchError } = await useApi('/api/favorites', 'POST', {
          product_id: productId,
          fragrance_id: fragranceId
        })

        if (fetchError.value) {
          // Si es error de autenticación, cambiar a modo invitado
          if (fetchError.value.includes('401') || fetchError.value.includes('403')) {
            localStorage.removeItem('token');
            return await addToFavorites(productId, fragranceId, productData);
          }
          error.value = fetchError.value
          return false
        }

        return data.value?.success
      } else {
        // Usuario invitado - agregar a localStorage
        const localFavorites = loadFavoritesFromLocalStorage();
        const key = createFavoriteKey(productId, fragranceId);

        if (!localFavorites.some(fav => fav.key === key)) {
          localFavorites.push({
            key,
            product_id: parseInt(productId),
            fragrance_id: parseInt(fragranceId),
            ...productData
          });
          saveFavoritesToLocalStorage(localFavorites);
        }
        return true;
      }
    } catch (err) {
      error.value = err.message
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Quitar de favoritos
   * @param {number} productId - ID del producto
   * @param {number} fragranceId - ID de la fragancia
   */
  const removeFromFavorites = async (productId, fragranceId) => {
    loading.value = true
    error.value = null

    try {
      if (isAuthenticated()) {
        // Usuario autenticado - eliminar del backend
        const { data, error: fetchError } = await useApi(`/api/favorites/product/${productId}/fragrance/${fragranceId}`, 'DELETE')

        if (fetchError.value) {
          error.value = fetchError.value
          return false
        }

        return data.value?.success
      } else {
        // Usuario invitado - eliminar de localStorage
        const localFavorites = loadFavoritesFromLocalStorage();
        const key = createFavoriteKey(productId, fragranceId);
        const filteredFavorites = localFavorites.filter(fav => fav.key !== key);
        saveFavoritesToLocalStorage(filteredFavorites);
        return true;
      }
    } catch (err) {
      error.value = err.message
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Eliminar favorito por ID (para uso desde lista de favoritos)
   * @param {number} favoriteId - ID del favorito en backend
   */
  const removeFavoriteById = async (favoriteId) => {
    loading.value = true
    error.value = null

    try {
      if (isAuthenticated()) {
        const { data, error: fetchError } = await useApi(`/api/favorites/${favoriteId}`, 'DELETE')

        if (fetchError.value) {
          error.value = fetchError.value
          return false
        }

        return data.value?.success
      }
      return false;
    } catch (err) {
      error.value = err.message
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Toggle favorito (agregar o quitar)
   * @param {number} productId - ID del producto
   * @param {number} fragranceId - ID de la fragancia
   * @param {Object} productData - Datos adicionales (para localStorage)
   */
  const toggleFavorite = async (productId, fragranceId, productData = {}) => {
    const isFav = await isFavorite(productId, fragranceId)

    if (isFav) {
      return await removeFromFavorites(productId, fragranceId)
    } else {
      return await addToFavorites(productId, fragranceId, productData)
    }
  }

  /**
   * Obtener todos los favoritos
   * @returns {Array} Lista de favoritos con producto y fragancia
   */
  const getFavorites = async () => {
    loading.value = true
    error.value = null

    try {
      if (isAuthenticated()) {
        // Usuario autenticado - obtener del backend
        console.log('🔍 [FAVORITES] Obteniendo favoritos del backend...');
        const { data, error: fetchError } = await useApi('/api/favorites', 'GET')

        if (fetchError.value) {
          console.error('❌ [FAVORITES] Error obteniendo favoritos:', fetchError.value);
          // Si es error de autenticación, usar localStorage
          if (fetchError.value.includes('401') || fetchError.value.includes('403')) {
            const localFavorites = loadFavoritesFromLocalStorage();
            console.log('📦 [FAVORITES] Fallback a localStorage:', localFavorites);
            return localFavorites;
          }
          error.value = fetchError.value
          return []
        }

        const favoritesArray = data.value?.data?.favorites || []
        console.log('✅ [FAVORITES] Favoritos del backend:', favoritesArray.length, 'items');
        return favoritesArray
      } else {
        // Usuario invitado - obtener de localStorage
        const localFavorites = loadFavoritesFromLocalStorage();
        return localFavorites;
      }
    } catch (err) {
      error.value = err.message
      return []
    } finally {
      loading.value = false
    }
  }

  // Alias para compatibilidad con código anterior
  const isProductInFavorites = async (productId) => {
    // Para compatibilidad: verificar si algún favorito tiene este producto
    const favorites = await getFavorites();
    return favorites.some(fav =>
      (fav.product_id || fav.product?.id) === parseInt(productId)
    );
  }

  return {
    loading,
    error,
    // Métodos nuevos (product + fragrance)
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    removeFavoriteById,
    toggleFavorite,
    getFavorites,
    // Alias para compatibilidad
    isProductInFavorites
  }
}
