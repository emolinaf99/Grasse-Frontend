import { ref } from 'vue';
import { fragranceImageUrl } from '@/js/utils/fragranceImage.js';

// Cuerpo de la petición para crear/actualizar una fragancia. Es JSON, salvo que haya que subir o quitar
// la foto del perfume original: ahí va como formulario (multipart) con el archivo en el campo "image".
const buildFragranceRequest = (data, { imageFile = null, removeImage = false } = {}) => {
  if (!imageFile && !removeImage) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    };
  }

  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  });

  if (imageFile) form.append('image', imageFile);
  else form.append('remove_image', 'true');

  // Sin Content-Type: el navegador lo completa con el límite del formulario
  return { body: form };
};

// Mensaje del servidor (por ejemplo "La foto es demasiado grande") o, si no hay, el código HTTP
const readResponseError = async (response) => {
  try {
    const result = await response.json();
    if (result?.message) return result.message;
  } catch (err) {
    // La respuesta no traía JSON
  }
  return `Error ${response.status}: ${response.statusText}`;
};

export const useFragrances = () => {
  const loading = ref(false);
  const error = ref(null);
  const fragrances = ref([]);

  // Obtener todas las fragancias con filtros opcionales
  const getAllFragrances = async (options = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      if (options.house_id) queryParams.append('house_id', options.house_id);
      if (options.gender) queryParams.append('gender', options.gender);
      if (options.category) queryParams.append('category', options.category);
      if (options.search) queryParams.append('search', options.search);
      if (options.featured !== undefined) queryParams.append('featured', options.featured);
      if (options.is_active !== undefined) queryParams.append('is_active', options.is_active);
      if (options.has_image !== undefined) queryParams.append('has_image', options.has_image);

      const url = `/api/fragrances${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        // El backend devuelve result.data directamente como array de fragancias
        fragrances.value = result.data;
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener las fragancias');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching fragrances:', err);
      return [];
    } finally {
      loading.value = false;
    }
  };

  // Obtener fragancias destacadas
  const getFeaturedFragrances = async () => {
    return await getAllFragrances({ featured: true });
  };

  // Obtener una fragancia específica por ID
  const getFragranceById = async (id) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/fragrances/${id}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        // El backend devuelve result.data directamente como fragancia
        return result.data;
      } else {
        throw new Error(result.message || 'Error al obtener la fragancia');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching fragrance:', err);
      return null;
    } finally {
      loading.value = false;
    }
  };

  // Obtener las imágenes de una fragancia
  const getFragranceImages = (fragrance) => {
    if (!fragrance || !fragrance.images || !Array.isArray(fragrance.images)) {
      return [];
    }

    return fragrance.images
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(img => `/uploads/fragrances/${img.image_url}`);
  };

  // Obtener la imagen principal de una fragancia
  const getMainImage = (fragrance) => {
    if (!fragrance) return null;

    // Foto del perfume original que sube el administrador
    const photo = fragranceImageUrl(fragrance);
    if (photo) return photo;

    if (fragrance.images && fragrance.images.length > 0) {
      const mainImage = fragrance.images.find(img => img.is_main);
      if (mainImage) {
        return `/uploads/fragrances/${mainImage.image_url}`;
      }
      // Si no hay imagen principal, devolver la primera
      return `/uploads/fragrances/${fragrance.images[0].image_url}`;
    }

    if (fragrance.main_image) {
      return `/uploads/fragrances/${fragrance.main_image}`;
    }

    return null;
  };

  // Obtener volúmenes disponibles para una fragancia en una categoría específica
  const getAvailableVolumes = (fragrance, categoryId = null) => {
    if (!fragrance || !fragrance.variants) return [];

    let filteredVariants = fragrance.variants;

    // Filtrar por categoría si se especifica
    if (categoryId) {
      filteredVariants = fragrance.variants.filter(variant => variant.category_id === categoryId);
    }

    // Obtener volúmenes únicos con stock disponible
    const uniqueVolumes = [];
    const seenVolumeIds = new Set();

    filteredVariants.forEach(variant => {
      if (!seenVolumeIds.has(variant.volume_id) && variant.stock > 0) {
        seenVolumeIds.add(variant.volume_id);
        uniqueVolumes.push({
          ...variant.volume,
          variant_id: variant.id,
          price: variant.price,
          discount_percentage: variant.discount_percentage,
          final_price: variant.final_price,
          stock: variant.stock
        });
      }
    });

    return uniqueVolumes;
  };

  // Obtener categorías disponibles para una fragancia
  const getAvailableCategories = (fragrance) => {
    if (!fragrance || !fragrance.variants) return [];

    const uniqueCategories = [];
    const seenCategoryIds = new Set();

    fragrance.variants.forEach(variant => {
      if (variant.category && !seenCategoryIds.has(variant.category_id) && variant.stock > 0) {
        seenCategoryIds.add(variant.category_id);
        uniqueCategories.push(variant.category);
      }
    });

    return uniqueCategories;
  };

  // Obtener el stock de una variante específica
  const getVariantStock = (fragrance, volumeId, categoryId) => {
    if (!fragrance || !fragrance.variants) return 0;

    const variant = fragrance.variants.find(v =>
      v.volume_id === volumeId && v.category_id === categoryId
    );

    return variant ? variant.stock : 0;
  };

  // Obtener variante específica
  const getVariant = (fragrance, volumeId, categoryId) => {
    if (!fragrance || !fragrance.variants) return null;

    return fragrance.variants.find(v =>
      v.volume_id === volumeId && v.category_id === categoryId
    );
  };

  // Crear fragancia (admin)
  const createFragrance = async (fragranceData, imageFile = null) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch('/api/fragrances', {
        method: 'POST',
        credentials: 'include',
        ...buildFragranceRequest(fragranceData, { imageFile })
      });

      if (!response.ok) {
        throw new Error(await readResponseError(response));
      }

      const result = await response.json();

      if (result.success) {
        return result;
      } else {
        throw new Error(result.message || 'Error al crear fragancia');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error creating fragrance:', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // Actualizar fragancia (admin)
  const updateFragrance = async (id, fragranceData, imageChange = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/fragrances/${id}`, {
        method: 'PUT',
        credentials: 'include',
        ...buildFragranceRequest(fragranceData, imageChange)
      });

      if (!response.ok) {
        throw new Error(await readResponseError(response));
      }

      const result = await response.json();

      if (result.success) {
        return result;
      } else {
        throw new Error(result.message || 'Error al actualizar fragancia');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error updating fragrance:', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // Eliminar fragancia (admin)
  const deleteFragrance = async (id) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/fragrances/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success) {
        return result;
      } else {
        throw new Error(result.message || 'Error al eliminar fragancia');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error deleting fragrance:', err);
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    error,
    fragrances,
    getAllFragrances,
    getFeaturedFragrances,
    getFragranceById,
    getFragranceImages,
    getMainImage,
    getAvailableVolumes,
    getAvailableCategories,
    getVariantStock,
    getVariant,
    createFragrance,
    updateFragrance,
    deleteFragrance
  };
};
