import { ref, readonly } from 'vue';

// URL base de la API
const API_BASE_URL = import.meta.env.MODE === 'production'
  ? 'https://api.grassehouse.co'
  : 'http://localhost:3001';

// Estado global del banner
const bannerUrl = ref(null); // Inicia sin imagen para evitar flash
const loading = ref(true); // Inicia en true para mostrar loader
const error = ref(null);

// Función para cargar banner desde el backend
const loadBanner = async () => {
  loading.value = true;
  error.value = null;

  try {
    const url = `${API_BASE_URL}/api/banner`;
    console.log('Cargando banner desde:', url);
    const response = await fetch(url);

    console.log('Response status:', response.status);

    if (response.ok) {
      const data = await response.json();
      console.log('Banner data received:', data);

      if (data.success && data.banner) {
        console.log('Actualizando banner URL a:', data.banner);
        bannerUrl.value = data.banner;
      } else {
        console.log('No banner data found, using default');
        // Si no hay banner en DB, usar la imagen por defecto
        bannerUrl.value = '/img/imgBanner.png';
      }
    } else {
      console.error('Error response:', response.status, response.statusText);
      error.value = `Error ${response.status}: ${response.statusText}`;
      // En caso de error, usar imagen por defecto
      bannerUrl.value = '/img/imgBanner.png';
    }
  } catch (err) {
    console.error('Error loading banner:', err);
    error.value = err.message;
    // En caso de error, usar imagen por defecto
    bannerUrl.value = '/img/imgBanner.png';
  } finally {
    loading.value = false;
  }
};

// Función para actualizar el banner (reactiva)
const updateBanner = (newBannerUrl) => {
  console.log('Actualizando banner reactivamente a:', newBannerUrl);
  bannerUrl.value = newBannerUrl;
};

// Función para resetear a imagen por defecto
const resetToDefault = () => {
  bannerUrl.value = '/img/imgBanner.png';
};

// Hook principal
export const useBanner = () => {
  return {
    // Estado (readonly para evitar modificaciones externas)
    bannerUrl: readonly(bannerUrl),
    loading: readonly(loading),
    error: readonly(error),
    
    // Métodos
    loadBanner,
    updateBanner,
    resetToDefault
  };
};