import { ref } from 'vue';

/**
 * Composable useProducts - Tienda de Perfumes
 *
 * Maneja productos base (envase/empaque) y la selección de Casa/Referencia
 * - Precio FIJO por producto
 * - Stock INFINITO (todo es bajo pedido)
 * - Imágenes del producto, no de la fragancia
 */
export const useProducts = () => {
  const loading = ref(false);
  const error = ref(null);
  const houses = ref([]);
  const fragrances = ref([]);

  // Obtener un producto por ID
  const getProductById = async (id) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/products/${id}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener el producto');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching product:', err);
      return null;
    } finally {
      loading.value = false;
    }
  };

  // Obtener todos los productos con filtros
  const getProducts = async (params = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value);
        }
      });

      const url = `/api/products${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener productos');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching products:', err);
      return { products: [], pagination: null };
    } finally {
      loading.value = false;
    }
  };

  // Obtener productos nuevos
  const getNewProducts = async (params = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value);
        }
      });

      const url = `/api/products/nuevo${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener productos nuevos');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching new products:', err);
      return { products: [], pagination: null };
    } finally {
      loading.value = false;
    }
  };

  // Obtener productos en rebaja
  const getSaleProducts = async (params = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value);
        }
      });

      const url = `/api/products/rebajas${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener productos en rebaja');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching sale products:', err);
      return { products: [], pagination: null };
    } finally {
      loading.value = false;
    }
  };

  // Obtener todas las casas (marcas)
  const getHouses = async () => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch('/api/products/houses', {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        houses.value = result.data.houses || [];
        return houses.value;
      } else {
        throw new Error(result.message || 'Error al obtener casas');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching houses:', err);
      return [];
    } finally {
      loading.value = false;
    }
  };

  // Obtener fragancias de una casa específica
  const getFragrancesByHouse = async (houseId, gender = null) => {
    if (!houseId) {
      fragrances.value = [];
      return [];
    }

    loading.value = true;
    error.value = null;

    try {
      let url = `/api/products/houses/${houseId}/fragrances`;
      if (gender) {
        url += `?gender=${gender}`;
      }

      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        fragrances.value = result.data.fragrances || [];
        return fragrances.value;
      } else {
        throw new Error(result.message || 'Error al obtener referencias');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching fragrances:', err);
      return [];
    } finally {
      loading.value = false;
    }
  };

  // Obtener URL de imagen del producto
  const getProductImage = (product) => {
    if (!product) return '/placeholder-product.png';

    if (product.main_image) {
      return `/uploads/products/${product.main_image}`;
    }

    return '/placeholder-product.png';
  };

  // Calcular precio final con descuento
  const calculateFinalPrice = (product) => {
    if (!product) return 0;

    const price = parseFloat(product.price) || 0;
    const discount = parseFloat(product.discount_percentage) || 0;

    if (discount > 0) {
      return price - (price * discount / 100);
    }

    return price;
  };

  // Formatear precio en formato colombiano
  const formatPrice = (price) => {
    return Math.floor(parseFloat(price) || 0).toLocaleString('es-CO');
  };

  return {
    loading,
    error,
    houses,
    fragrances,
    getProductById,
    getProducts,
    getNewProducts,
    getSaleProducts,
    getHouses,
    getFragrancesByHouse,
    getProductImage,
    calculateFinalPrice,
    formatPrice
  };
};
