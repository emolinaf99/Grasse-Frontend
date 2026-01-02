/**
 * Helper para hacer peticiones al microservicio ERP
 * Incluye automáticamente las cookies de autenticación
 */

// En desarrollo: usa el proxy de Vite (http://localhost:5173/api/erp → http://localhost:3002/api/erp)
// En producción: usa la URL relativa que apunta al mismo dominio
const ERP_BASE_URL = import.meta.env.MODE === 'production'
  ? '/api/erp'  // Producción: URL relativa
  : '/api/erp'; // Desarrollo: pasa por el proxy de Vite

export const erpFetch = async (endpoint, options = {}) => {
  const url = `${ERP_BASE_URL}${endpoint}`;

  const defaultOptions = {
    credentials: 'include', // Importante: incluir cookies
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  };

  console.log(`🔌 [ERP API] ${options.method || 'GET'} ${url}`);

  try {
    const response = await fetch(url, defaultOptions);

    console.log(`🔌 [ERP API] Response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`🔌 [ERP API] Error response:`, errorText);
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log(`🔌 [ERP API] Response data:`, data);

    return data;
  } catch (error) {
    console.error(`🔌 [ERP API] Request failed:`, error);
    throw error;
  }
};
