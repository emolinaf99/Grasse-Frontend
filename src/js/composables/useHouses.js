import { ref } from 'vue';

export const useHouses = () => {
  const loading = ref(false);
  const error = ref(null);
  const houses = ref([]);

  // Obtener todas las casas de perfumes
  const getAllHouses = async (options = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      if (options.featured !== undefined) {
        queryParams.append('featured', options.featured);
      }

      const url = `/api/houses${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        houses.value = result.data.houses;
        return result.data.houses;
      } else {
        throw new Error(result.message || 'Error al obtener las casas de perfumes');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching houses:', err);
      return [];
    } finally {
      loading.value = false;
    }
  };

  // Obtener una casa específica por ID
  const getHouseById = async (id) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/houses/${id}`, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data.house;
      } else {
        throw new Error(result.message || 'Error al obtener la casa de perfumes');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching house:', err);
      return null;
    } finally {
      loading.value = false;
    }
  };

  // Obtener las fragancias de una casa específica
  const getFragrancesByHouse = async (houseId, options = {}) => {
    loading.value = true;
    error.value = null;

    try {
      const queryParams = new URLSearchParams();
      if (options.gender) queryParams.append('gender', options.gender);
      if (options.category) queryParams.append('category', options.category);
      if (options.featured !== undefined) queryParams.append('featured', options.featured);

      const url = `/api/houses/${houseId}/fragrances${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await fetch(url, {
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        return result.data.fragrances;
      } else {
        throw new Error(result.message || 'Error al obtener las fragancias');
      }
    } catch (err) {
      error.value = err.message;
      console.error('Error fetching fragrances for house:', err);
      return [];
    } finally {
      loading.value = false;
    }
  };

  return {
    loading,
    error,
    houses,
    getAllHouses,
    getHouseById,
    getFragrancesByHouse
  };
};
