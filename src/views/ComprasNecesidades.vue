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
const sortBy = ref('priority'); // 'priority', 'house', 'fragrance'

// Modal de pedido realizado
const showModal = ref(false);
const hayAgotadas = ref(null); // null = sin responder, true = sí hay, false = no hay
const referenciasAgotadas = ref([]);
const processingPedido = ref(false);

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
            case 'priority':
                // Ordenar por fecha más antigua primero (mayor prioridad)
                return new Date(a.fecha_pedido_mas_antiguo) - new Date(b.fecha_pedido_mas_antiguo);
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

// Computed para generar el mensaje de pedido
const mensajePedido = computed(() => {
    if (filteredNecesidades.value.length === 0) {
        return 'Buenos dias como estas? para realizar el siguiente pedido por favor:';
    }

    const items = filteredNecesidades.value.map(item => {
        const fragranceName = (item.fragrance_name || '').trim();
        const houseName = (item.house_name || '').trim();
        const gramos = formatNumber(item.total_gramos_fragancia);
        return `- ${fragranceName} / ${houseName}: ${gramos} gramos`;
    }).join('\n');

    return `Buenos dias como estas? para realizar el siguiente pedido por favor:\n\n${items}`;
});

// Función para formatear la fecha (convierte UTC del servidor a hora local del navegador)
const formatDate = (dateString) => {
    if (!dateString) return '';

    let date = new Date(dateString);

    // Si la fecha no tiene zona horaria, interpretarla como UTC
    if (typeof dateString === 'string' && !dateString.endsWith('Z') && !dateString.includes('+')) {
        date = new Date(dateString + 'Z');
    }

    if (isNaN(date.getTime())) return '';

    return date.toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};

// Función para calcular días desde el pedido
const getDiasDesde = (dateString) => {
    if (!dateString) return 0;
    const fecha = new Date(dateString);
    const hoy = new Date();
    const diffTime = hoy - fecha;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
};

// Función para copiar el mensaje al portapapeles
const copiarMensaje = async () => {
    try {
        await navigator.clipboard.writeText(mensajePedido.value);
        alert('Mensaje copiado al portapapeles');
    } catch (err) {
        console.error('Error al copiar:', err);
        alert('Error al copiar el mensaje');
    }
};

// Función para abrir WhatsApp con el mensaje
const realizarPedidoWhatsApp = () => {
    const numeroWhatsApp = '573003268892'; // Número sin el símbolo +
    const mensaje = encodeURIComponent(mensajePedido.value);
    const urlWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensaje}`;
    window.open(urlWhatsApp, '_blank');
};

// Funciones del modal de pedido realizado
const abrirModalPedido = () => {
    showModal.value = true;
    hayAgotadas.value = null;
    referenciasAgotadas.value = [];
};

const cerrarModal = () => {
    showModal.value = false;
    hayAgotadas.value = null;
    referenciasAgotadas.value = [];
};

const responderNoAgotadas = async () => {
    processingPedido.value = true;
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/erp/ventas/cambiar-estado-pedidos-activos', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nuevo_estado: 'processing' })
        });

        if (!response.ok) {
            throw new Error('Error al cambiar el estado de los pedidos');
        }

        const data = await response.json();

        if (data.success) {
            alert(`✅ ${data.data.pedidos_actualizados} pedido(s) cambiado(s) a "En Procesamiento"`);
            cerrarModal();
            await loadNecesidades(); // Recargar necesidades
        } else {
            throw new Error(data.message || 'Error desconocido');
        }
    } catch (err) {
        console.error('Error:', err);
        alert('Error al cambiar el estado de los pedidos: ' + err.message);
    } finally {
        processingPedido.value = false;
    }
};

const responderSiAgotadas = () => {
    hayAgotadas.value = true;
};

const toggleReferenciaAgotada = (fragranceName) => {
    const index = referenciasAgotadas.value.indexOf(fragranceName);
    if (index > -1) {
        referenciasAgotadas.value.splice(index, 1);
    } else {
        referenciasAgotadas.value.push(fragranceName);
    }
};

const finalizarPedido = async () => {
    if (referenciasAgotadas.value.length === 0) {
        alert('Debes seleccionar al menos una referencia agotada');
        return;
    }

    processingPedido.value = true;
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/erp/ventas/cambiar-estado-pedidos-activos', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nuevo_estado: 'processing',
                fragancias_agotadas: referenciasAgotadas.value
            })
        });

        if (!response.ok) {
            throw new Error('Error al cambiar el estado de los pedidos');
        }

        const data = await response.json();

        if (data.success) {
            const mensajes = [
                `✅ ${data.data.items_marcados_como_purchased} fragancia(s) pedida(s) exitosamente`,
                data.data.pedidos_actualizados > 0
                    ? `📦 ${data.data.pedidos_actualizados} pedido(s) cambiado(s) a "En Procesamiento"`
                    : null,
                referenciasAgotadas.value.length > 0
                    ? `\n⚠️ Fragancias agotadas (pendientes de pedido):\n${referenciasAgotadas.value.join('\n')}`
                    : null
            ].filter(Boolean).join('\n');

            alert(mensajes);
            cerrarModal();
            await loadNecesidades(); // Recargar necesidades
        } else {
            throw new Error(data.message || 'Error desconocido');
        }
    } catch (err) {
        console.error('Error:', err);
        alert('Error al cambiar el estado de los pedidos: ' + err.message);
    } finally {
        processingPedido.value = false;
    }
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
                            <option value="priority">Prioridad (más antiguo primero)</option>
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
                    <div class="fragrance-main">
                        <div class="fragrance-info">
                            <span class="house-name">{{ item.house_name }}</span>
                            <span class="fragrance-divider">/</span>
                            <span class="fragrance-name">{{ item.fragrance_name }}</span>
                        </div>
                        <div class="fragrance-fecha" v-if="item.fecha_pedido_mas_antiguo">
                            <i class="fas fa-clock"></i>
                            <span class="fecha-text">{{ formatDate(item.fecha_pedido_mas_antiguo) }}</span>
                            <span class="dias-pendiente" :class="{ 'urgente': getDiasDesde(item.fecha_pedido_mas_antiguo) > 7 }">
                                ({{ getDiasDesde(item.fecha_pedido_mas_antiguo) }} días)
                            </span>
                        </div>
                    </div>
                    <div class="fragrance-total">
                        <span class="total-value">{{ formatNumber(item.total_gramos_fragancia) }}</span>
                        <span class="total-unit">gr</span>
                    </div>
                </div>
            </div>

            <!-- Mensaje de Pedido -->
            <div v-if="!loading && !error && filteredNecesidades.length > 0" class="mensaje-pedido-section">
                <div class="mensaje-header">
                    <h3>Mensaje para Pedido</h3>
                    <button @click="copiarMensaje" class="copiar-button">
                        <i class="fas fa-copy"></i>
                        Copiar
                    </button>
                </div>
                <textarea
                    :value="mensajePedido"
                    readonly
                    class="mensaje-textarea"
                    rows="10"
                ></textarea>
                <button @click="realizarPedidoWhatsApp" class="whatsapp-button">
                    <i class="fab fa-whatsapp"></i>
                    Realizar Pedido
                </button>
                <button @click="abrirModalPedido" class="pedido-realizado-button">
                    <i class="fas fa-check-circle"></i>
                    Pedido Realizado
                </button>
            </div>
        </div>

        <!-- Modal de Pedido Realizado -->
        <div v-if="showModal" class="modal-overlay" @click="cerrarModal">
            <div class="modal-content" @click.stop>
                <button @click="cerrarModal" class="modal-close">
                    <i class="fas fa-times"></i>
                </button>

                <!-- Pregunta inicial -->
                <div v-if="hayAgotadas === null" class="modal-body">
                    <h3 class="modal-title">¿Hubo alguna fragancia que está agotada?</h3>
                    <div class="modal-buttons">
                        <button @click="responderNoAgotadas" :disabled="processingPedido" class="modal-button no-button">
                            <i class="fas fa-times-circle"></i>
                            No
                        </button>
                        <button @click="responderSiAgotadas" class="modal-button si-button">
                            <i class="fas fa-check-circle"></i>
                            Sí
                        </button>
                    </div>
                </div>

                <!-- Selección de fragancias agotadas -->
                <div v-else-if="hayAgotadas === true" class="modal-body">
                    <h3 class="modal-title">Selecciona las referencias agotadas</h3>
                    <div class="referencias-list">
                        <label
                            v-for="(item, index) in filteredNecesidades"
                            :key="index"
                            class="referencia-item"
                        >
                            <input
                                type="checkbox"
                                :value="`${item.fragrance_name} / ${item.house_name}`"
                                @change="toggleReferenciaAgotada(`${item.fragrance_name} / ${item.house_name}`)"
                                :checked="referenciasAgotadas.includes(`${item.fragrance_name} / ${item.house_name}`)"
                            />
                            <span class="referencia-text">
                                {{ item.fragrance_name }} / {{ item.house_name }}
                            </span>
                        </label>
                    </div>
                    <button
                        @click="finalizarPedido"
                        :disabled="processingPedido"
                        class="finalizar-button"
                    >
                        <i class="fas fa-check"></i>
                        {{ processingPedido ? 'Procesando...' : 'Finalizar Pedido' }}
                    </button>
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

.fragrance-main {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    flex: 1;
}

.fragrance-info {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.fragrance-fecha {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8125rem;
    color: var(--color-medium);
    margin-left: 0.25rem;
}

.fragrance-fecha i {
    font-size: 0.75rem;
    color: var(--color-light);
}

.fecha-text {
    font-weight: 400;
}

.dias-pendiente {
    font-weight: 500;
    color: var(--color-medium);
}

.dias-pendiente.urgente {
    color: #B56B6B;
    font-weight: 600;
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

/* Mensaje de Pedido */
.mensaje-pedido-section {
    background: #FFFFFF;
    border: 1px solid #E8E8E8;
    border-radius: 6px;
    padding: 1.5rem;
    margin-top: 2rem;
}

.mensaje-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
}

.mensaje-header h3 {
    font-size: 1.125rem;
    font-weight: 500;
    color: #2C2C2C;
    margin: 0;
    letter-spacing: 0.02em;
}

.copiar-button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 1.25rem;
    background: #A58A79;
    color: #FFFFFF;
    border: none;
    border-radius: 4px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    letter-spacing: 0.03em;
}

.copiar-button:hover {
    background: #8F7766;
    transform: translateY(-1px);
}

.copiar-button i {
    font-size: 0.875rem;
}

.mensaje-textarea {
    width: 100%;
    padding: 1rem;
    border: 1px solid #E8E8E8;
    border-radius: 4px;
    font-size: 0.95rem;
    font-family: 'Roboto', monospace;
    color: #2C2C2C;
    background: #FAFAFA;
    resize: vertical;
    min-height: 200px;
    line-height: 1.6;
    transition: border-color 0.2s ease;
    margin-bottom: 1rem;
}

.mensaje-textarea:focus {
    outline: none;
    border-color: #A58A79;
    box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.whatsapp-button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1rem 1.5rem;
    background: #25D366;
    color: #FFFFFF;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    box-shadow: 0 2px 8px rgba(37, 211, 102, 0.3);
}

.whatsapp-button:hover {
    background: #20BA5A;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(37, 211, 102, 0.4);
}

.whatsapp-button:active {
    transform: translateY(0);
}

.whatsapp-button i {
    font-size: 1.5rem;
}

.pedido-realizado-button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1rem 1.5rem;
    background: #A58A79;
    color: #FFFFFF;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    margin-top: 1rem;
    box-shadow: 0 2px 8px rgba(165, 138, 121, 0.3);
}

.pedido-realizado-button:hover {
    background: #8F7766;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(165, 138, 121, 0.4);
}

.pedido-realizado-button:active {
    transform: translateY(0);
}

.pedido-realizado-button i {
    font-size: 1.5rem;
}

/* Modal */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    padding: 1rem;
}

.modal-content {
    background: #FFFFFF;
    border-radius: 12px;
    max-width: 600px;
    width: 100%;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    position: relative;
}

.modal-close {
    position: absolute;
    top: 1rem;
    right: 1rem;
    background: transparent;
    border: none;
    font-size: 1.5rem;
    color: #6B6B6B;
    cursor: pointer;
    transition: color 0.2s ease;
    padding: 0.5rem;
    line-height: 1;
}

.modal-close:hover {
    color: #2C2C2C;
}

.modal-body {
    padding: 2.5rem 2rem 2rem;
}

.modal-title {
    font-size: 1.5rem;
    font-weight: 500;
    color: #2C2C2C;
    margin: 0 0 2rem 0;
    text-align: center;
    line-height: 1.4;
}

.modal-buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}

.modal-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
    border: none;
    border-radius: 8px;
    font-size: 1.125rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.modal-button i {
    font-size: 1.5rem;
}

.no-button {
    background: #B56B6B;
    color: #FFFFFF;
}

.no-button:hover:not(:disabled) {
    background: #A55555;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(181, 107, 107, 0.4);
}

.si-button {
    background: #6B9B6B;
    color: #FFFFFF;
}

.si-button:hover {
    background: #5A8A5A;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(107, 155, 107, 0.4);
}

.modal-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.referencias-list {
    max-height: 400px;
    overflow-y: auto;
    border: 1px solid #E8E8E8;
    border-radius: 6px;
    padding: 1rem;
    margin-bottom: 1.5rem;
}

.referencia-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    cursor: pointer;
    border-radius: 4px;
    transition: background 0.2s ease;
}

.referencia-item:hover {
    background: #FAFAFA;
}

.referencia-item input[type="checkbox"] {
    width: 20px;
    height: 20px;
    cursor: pointer;
    accent-color: #A58A79;
}

.referencia-text {
    font-size: 0.95rem;
    color: #2C2C2C;
    flex: 1;
}

.finalizar-button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
    background: #2C2C2C;
    color: #FFFFFF;
    border: none;
    border-radius: 8px;
    font-size: 1.125rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.finalizar-button:hover:not(:disabled) {
    background: #A58A79;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(44, 44, 44, 0.3);
}

.finalizar-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.finalizar-button i {
    font-size: 1.25rem;
}

@media (max-width: 768px) {
    .mensaje-pedido-section {
        padding: 1rem;
        margin-top: 1.5rem;
    }

    .mensaje-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 1rem;
    }

    .copiar-button {
        width: 100%;
        justify-content: center;
    }

    .mensaje-textarea {
        font-size: 0.875rem;
        margin-bottom: 1rem;
    }

    .whatsapp-button {
        font-size: 0.9375rem;
        padding: 0.875rem 1.25rem;
    }

    .whatsapp-button i {
        font-size: 1.25rem;
    }

    .pedido-realizado-button {
        font-size: 0.9375rem;
        padding: 0.875rem 1.25rem;
    }

    .pedido-realizado-button i {
        font-size: 1.25rem;
    }

    .modal-content {
        max-height: 90vh;
    }

    .modal-body {
        padding: 2rem 1.5rem 1.5rem;
    }

    .modal-title {
        font-size: 1.25rem;
    }

    .modal-buttons {
        grid-template-columns: 1fr;
    }

    .modal-button {
        font-size: 1rem;
        padding: 1rem 1.25rem;
    }

    .finalizar-button {
        font-size: 1rem;
        padding: 1rem 1.25rem;
    }
}
</style>
