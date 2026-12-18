<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '@/js/stores/userLogged.js';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

// State
const sidebarVisible = ref(false);
const burgerRef = ref(null);
const closeRef = ref(null);

// Check if user is admin
const isAdmin = computed(() => {
  return userStore.isLoggedIn && userStore.getUserRole === 'admin';
});

// Navegación agrupada del menú lateral
const navGroups = [
  { label: '', items: [
    { path: '/admin/dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt' }
  ] },
  { label: 'Catálogo', items: [
    { path: '/admin/productos', label: 'Productos', icon: 'fa-box' },
    { path: '/admin/categorias', label: 'Categorías', icon: 'fa-tags' },
    { path: '/admin/casas', label: 'Marcas', icon: 'fa-building' },
    { path: '/admin/fragancias', label: 'Fragancias', icon: 'fa-spray-can' }
  ] },
  { label: 'Ventas', items: [
    { path: '/admin/ventas', label: 'Ventas', icon: 'fa-chart-line' }
  ] },
  { label: 'Sitio web', items: [
    { path: '/admin/banner', label: 'Banner principal', icon: 'fa-image' },
    { path: '/admin/nosotros', label: 'Quiénes somos', icon: 'fa-info-circle' }
  ] },
  { label: 'Administración', items: [
    { path: '/admin/usuarios', label: 'Usuarios', icon: 'fa-users' }
  ] }
];
const navItems = navGroups.flatMap(group => group.items);

// Usuario en el pie del menú
const userName = computed(() => {
  const user = userStore.getUserInfo;
  return `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Administrador';
});

const userInitials = computed(() => {
  const user = userStore.getUserInfo;
  return ((user?.first_name?.[0] || '') + (user?.last_name?.[0] || '')).toUpperCase() || 'A';
});

// Computed para obtener el label de la sección actual
const currentSectionLabel = computed(() => {
  const currentItem = navItems.find(item => item.path === route.path);
  return currentItem?.label || 'Panel de Administración';
});

// El menú es fijo en escritorio; en tablet y celular se abre y se cierra
const toggleSidebar = () => {
  sidebarVisible.value = !sidebarVisible.value;
};

const closeSidebar = () => {
  sidebarVisible.value = false;
};

// Foco del teclado: al abrir va al botón de cerrar; al cerrar vuelve al botón de menú
watch(sidebarVisible, async (open) => {
  if (open) {
    await nextTick();
    closeRef.value?.focus();
  } else {
    burgerRef.value?.focus();
  }
});

const onKeydown = (e) => {
  if (e.key === 'Escape' && sidebarVisible.value) closeSidebar();
};

// Exponer para el botón de menú de la cabecera de la tienda
window.adminPanelToggleSidebar = toggleSidebar;

const logout = () => {
  userStore.logout();
  router.push('/login');
};

// El panel reemplaza el marco de la tienda (cabecera, pie y botones flotantes):
// se marca en <body> para ocultarlo por CSS solo cuando hay un administrador
watch(isAdmin, (admin) => {
  if (admin) document.body.setAttribute('data-admin-shell', '');
  else document.body.removeAttribute('data-admin-shell');
}, { immediate: true });

// Check authentication on mount
onMounted(() => {
  if (!isAdmin.value) {
    router.push('/');
  }

  // Añadir data-route al body para CSS condicional
  document.body.setAttribute('data-route', '/admin');
  document.addEventListener('keydown', onKeydown);
});

// Watch for authentication changes
const stopWatching = userStore.$subscribe(() => {
  if (!isAdmin.value) {
    router.push('/');
  }
});

// Clean up watcher and exposed methods
onBeforeUnmount(() => {
  stopWatching();
  document.removeEventListener('keydown', onKeydown);
  delete window.adminPanelToggleSidebar;

  // Limpiar los atributos del body al salir
  document.body.removeAttribute('data-route');
  document.body.removeAttribute('data-admin-shell');
});
</script>

<template>
  <div class="adminPanel" v-if="isAdmin" :class="{ 'sidebar-open': sidebarVisible }">

    <!-- Barra superior (tablet y celular). No es <header>: Header.css da posición fija a cualquier <header> -->
    <div class="adminTopbar">
      <button
        ref="burgerRef"
        type="button"
        class="adminTopbar__btn"
        aria-label="Abrir menú"
        aria-controls="admin-nav"
        :aria-expanded="sidebarVisible"
        @click="toggleSidebar"
      >
        <i class="fa-solid fa-bars" aria-hidden="true"></i>
      </button>
      <RouterLink to="/admin/dashboard" class="adminTopbar__brand" aria-label="Grasse, panel de administración">
        <img class="adminLogo" src="/img/logo-grasse-header.svg" alt="Grasse">
      </RouterLink>
      <RouterLink to="/" class="adminTopbar__btn" aria-label="Ver tienda" title="Ver tienda">
        <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
      </RouterLink>
    </div>

    <div class="adminOverlay" :class="{ show: sidebarVisible }" @click="closeSidebar"></div>

    <!-- Menú lateral -->
    <aside id="admin-nav" class="adminSidebar" :class="{ show: sidebarVisible }" aria-label="Administración">
      <div class="adminSidebar__brand">
        <RouterLink to="/admin/dashboard" class="adminSidebar__logo" aria-label="Grasse, panel de administración" @click="closeSidebar">
          <img class="adminLogo" src="/img/logo-grasse-header.svg" alt="Grasse">
        </RouterLink>
        <button ref="closeRef" type="button" class="adminSidebar__close" aria-label="Cerrar menú" @click="closeSidebar">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <p class="adminSidebar__tag">Panel de administración</p>

      <nav class="adminNav" aria-label="Secciones">
        <template v-for="group in navGroups" :key="group.label || 'inicio'">
          <p v-if="group.label" class="adminNav__label">{{ group.label }}</p>
          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="adminNav__item"
            active-class="active"
            @click="closeSidebar"
          >
            <i class="fas" :class="item.icon" aria-hidden="true"></i>
            <span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="adminSidebar__foot">
        <div class="adminUser">
          <span class="adminUser__avatar" aria-hidden="true">{{ userInitials }}</span>
          <div class="adminUser__text">
            <strong>{{ userName }}</strong>
            <small>Administrador</small>
          </div>
        </div>
        <RouterLink to="/" class="adminFootLink" @click="closeSidebar">
          <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
          Ver tienda
        </RouterLink>
        <button type="button" class="adminFootLink" @click="logout">
          <i class="fas fa-sign-out-alt" aria-hidden="true"></i>
          Cerrar sesión
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="adminContent">
      <div class="adminContentHeader">
        <h1>{{ currentSectionLabel }}</h1>
      </div>

      <!-- Router View - Renderiza los componentes hijos -->
      <router-view />
    </main>

  </div>

  <!-- Not authorized -->
  <div v-else class="adminPanel">
    <div class="adminContent" style="margin-left: 0; text-align: center; padding-top: 5rem;">
      <div class="adminCard">
        <h2 style="color: #dc3545; margin-bottom: 1rem;">
          <i class="fas fa-exclamation-triangle"></i>
          Acceso No Autorizado
        </h2>
        <p style="margin-bottom: 2rem;">
          No tienes permisos para acceder al panel de administración.
        </p>
        <RouterLink to="/" class="adminBtn adminBtnPrimary">
          <i class="fas fa-home"></i>
          Volver al Inicio
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style>
@import '@/assets/css/views/AdminPanel.css';
</style>
