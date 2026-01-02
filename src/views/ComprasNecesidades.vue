<script setup>
import { ref, onMounted, computed } from 'vue';
import { useUserStore } from '../js/stores/userLogged.js';

const userStore = useUserStore();
const necesidades = ref([]);
const loading = ref(true);
const error = ref(null);
const totalFragancias = ref(0);
const totalPedidosActivos = ref(0);

// Filtros
const searchQuery = ref('');
const sortBy = ref('volume'); // 'volume', 'house', 'fragrance'

const loadNecesidades = async () => {
    loading.value = true;
    error.value = null;

    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/erp/ventas/necesidades-fragancias', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al cargar las necesidades de fragancias');
        }

        const data = await response.json();

        if (data.success) {
            necesidades.value = data.data.necesidades;
            totalFragancias.value = data.data.total_fragancias;
            totalPedidosActivos.value = data.data.total_pedidos_activos;
        } else {
            throw new Error(data.message || 'Error desconocido');
        }
    } catch (err) {
        console.error('Error:', err);
        error.value = err.message;
    } finally {
        loading.value = false;
    }
};

// Computed para filtrar y ordenar
const filteredNecesidades = computed(() => {
    let result = [...necesidades.value];

    // Filtro de búsqueda
    if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase();
        result = result.filter(item =>
            item.fragrance_name.toLowerCase().includes(query) ||
            item.house_name.toLowerCase().includes(query)
        );
    }

    // Ordenar
    result.sort((a, b) => {
        switch (sortBy.value) {
            case 'volume':
                return b.total_gramos_fragancia - a.total_gramos_fragancia;
            case 'house':
                return a.house_name.localeCompare(b.house_name);
            case 'fragrance':
                return a.fragrance_name.localeCompare(b.fragrance_name);
            default:
                return 0;
        }
    });

    return result;
});

const formatNumber = (num) => {
    // Validar que el número sea válido antes de formatear
    const validNum = !isNaN(num) && num !== null && num !== undefined ? num : 0;
    return new Intl.NumberFormat('es-CO').format(validNum);
};

onMounted(() => {
    loadNecesidades();
});
</script>

<template>
    <div class="compras-container">
        <div class="compras-content">
            <!-- Header -->
            <div class="compras-header">
                <div class="header-title">
                    <h1>Fragancias a Comprar</h1>
                    <p class="header-subtitle">Fragancias requeridas según pedidos activos</p>
                </div>

                <div class="header-stats" v-if="!loading && !error">
                    <div class="stat-card">
                        <span class="stat-label">Fragancias</span>
                        <span class="stat-value">{{ totalFragancias }}</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-label">Pedidos Activos</span>
                        <span class="stat-value">{{ totalPedidosActivos }}</span>
                    </div>
                </div>
            </div>

            <!-- Filtros y Búsqueda -->
            <div class="filters-section" v-if="!loading && !error && necesidades.length > 0">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input
                        type="text"
                        v-model="searchQuery"
                        placeholder="Buscar por fragancia o casa..."
                        class="search-input"
                    />
                </div>

                <div class="filters-row">
                    <div class="filter-group">
                        <label>Ordenar por</label>
                        <select v-model="sortBy" class="filter-select">
                            <option value="volume">Mayor cantidad de fragancia</option>
                            <option value="house">Casa (A-Z)</option>
                            <option value="fragrance">Fragancia (A-Z)</option>
                        </select>
                    </div>
                </div>
            </div>

            <!-- Loading State -->
            <div v-if="loading" class="state-message">
                <div class="loading-spinner"></div>
                <p>Cargando necesidades...</p>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="state-message error">
                <i class="fas fa-exclamation-circle"></i>
                <p>{{ error }}</p>
                <button @click="loadNecesidades" class="retry-button">Reintentar</button>
            </div>

            <!-- Empty State -->
            <div v-else-if="necesidades.length === 0" class="state-message">
                <i class="fas fa-box-open"></i>
                <p>No hay pedidos activos en este momento</p>
            </div>

            <!-- Necesidades List -->
            <div v-else class="necesidades-list">
                <div v-if="filteredNecesidades.length === 0" class="state-message">
                    <i class="fas fa-search"></i>
                    <p>No se encontraron fragancias con los filtros aplicados</p>
                </div>

                <div
                    v-for="(item, index) in filteredNecesidades"
                    :key="index"
                    class="necesidad-row"
                >
                    <div class="fragrance-info">
                        <span class="house-name">{{ item.house_name }}</span>
                        <span class="fragrance-divider">/</span>
                        <span class="fragrance-name">{{ item.fragrance_name }}</span>
                    </div>
                    <div class="fragrance-total">
                        <span class="total-value">{{ formatNumber(item.total_gramos_fragancia) }}</span>
                        <span class="total-unit">gr</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
:root {
    --color-dark: #2C2C2C;
    --color-medium: #6B6B6B;
    --color-light: #9A9A9A;
    --color-border: #E8E8E8;
    --color-bg: #FAFAFA;
    --color-white: #FFFFFF;
    --color-accent: #A58A79;
    --color-accent-hover: #8B7366;
    --color-success: #6B9B6B;
    --color-danger: #B56B6B;
    --color-warning: #C4A35A;
}

.compras-container {
    min-height: 100vh;
    background: var(--color-bg);
    padding: 2rem 2rem;
    margin-top: 7rem;
}

.compras-content {
    max-width: 1400px;
    margin: 0 auto;
}

/* Header */
.compras-header {
    margin-bottom: 2rem;
}

.header-title h1 {
    font-size: 2rem;
    font-weight: 300;
    letter-spacing: 0.04em;
    color: var(--color-dark);
    margin: 0 0 0.5rem 0;
}

.header-subtitle {
    color: var(--color-medium);
    font-size: 0.95rem;
    margin: 0;
}

.header-stats {
    display: flex;
    gap: 1rem;
    margin-top: 1.5rem;
}

.stat-card {
    background: var(--color-white);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    padding: 1rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.stat-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-medium);
    font-weight: 500;
}

.stat-value {
    font-size: 1.75rem;
    font-weight: 300;
    color: var(--color-dark);
}

/* Filters */
.filters-section {
    background: var(--color-white);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    padding: 1.5rem;
    margin-bottom: 2rem;
}

.search-box {
    position: relative;
    margin-bottom: 1rem;
}

.search-box i {
    position: absolute;
    left: 1rem;
    top: 50%;
    transform: translateY(-50%);
    color: var(--color-light);
}

.search-input {
    width: 100%;
    padding: 0.875rem 1rem 0.875rem 2.75rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    font-size: 0.95rem;
    color: var(--color-dark);
    background: var(--color-white);
    transition: all 0.2s ease;
}

.search-input:focus {
    outline: none;
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.search-input::placeholder {
    color: var(--color-light);
}

.filters-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
}

.filter-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.filter-group label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-medium);
    font-weight: 500;
}

.filter-select {
    padding: 0.75rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    font-size: 0.95rem;
    color: var(--color-dark);
    background: var(--color-white);
    cursor: pointer;
    transition: all 0.2s ease;
}

.filter-select:focus {
    outline: none;
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

/* State Messages */
.state-message {
    text-align: center;
    padding: 4rem 2rem;
    color: var(--color-medium);
}

.state-message i {
    font-size: 3rem;
    color: var(--color-light);
    margin-bottom: 1rem;
}

.state-message p {
    font-size: 1rem;
    margin: 0;
}

.state-message.error i {
    color: var(--color-danger);
}

.loading-spinner {
    width: 40px;
    height: 40px;
    border: 3px solid var(--color-border);
    border-top-color: var(--color-accent);
    border-radius: 50%;
    margin: 0 auto 1rem;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

.retry-button {
    margin-top: 1rem;
    padding: 0.75rem 1.5rem;
    background: var(--color-dark);
    color: var(--color-white);
    border: none;
    border-radius: 4px;
    font-size: 0.95rem;
    cursor: pointer;
    transition: all 0.2s ease;
}

.retry-button:hover {
    background: var(--color-accent);
}

/* Necesidades List */
.necesidades-list {
    background: var(--color-white);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    overflow: hidden;
}

.necesidad-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid var(--color-border);
    transition: background 0.2s ease;
}

.necesidad-row:last-child {
    border-bottom: none;
}

.necesidad-row:hover {
    background: var(--color-bg);
}

.fragrance-info {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex: 1;
}

.house-name {
    font-size: 0.95rem;
    font-weight: 500;
    color: var(--color-medium);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.fragrance-divider {
    color: var(--color-border);
    font-weight: 300;
}

.fragrance-name {
    font-size: 1rem;
    font-weight: 400;
    color: var(--color-dark);
}

.fragrance-total {
    display: flex;
    align-items: baseline;
    gap: 0.25rem;
}

.total-value {
    font-size: 1.5rem;
    font-weight: 300;
    color: var(--color-accent);
}

.total-unit {
    font-size: 0.875rem;
    color: var(--color-medium);
    font-weight: 500;
}

/* Responsive */
@media (max-width: 768px) {
    .compras-container {
        padding: 2rem 2rem;
    }

    .header-title h1 {
        font-size: 1.5rem;
    }

    .header-stats {
        flex-direction: column;
    }

    .stat-card {
        padding: 0.875rem 1rem;
    }

    .filters-section {
        padding: 1rem;
    }

    .filters-row {
        grid-template-columns: 1fr;
    }

    .necesidad-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 1rem;
    }

    .fragrance-info {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
    }

    .fragrance-divider {
        display: none;
    }

    .fragrance-total {
        align-self: flex-end;
    }
}
</style>
