import { createRouter, createWebHistory } from 'vue-router'
import { ref } from 'vue'
import HomeView from '../views/HomeView.vue'

// Estado global de carga para transiciones de ruta
export const isRouteLoading = ref(false)
let loadingTimeout = null

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/Login.vue')
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('../views/Register.vue')
    },
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: () => import('../views/ForgotPassword.vue')
    },
    {
      path: '/reset-password/:token',
      name: 'ResetPassword',
      component: () => import('../views/ResetPassword.vue'),
      props: true
    },
    {
      path: '/wishlist',
      name: 'WishList',
      component: () => import('../views/WishList.vue'),
      meta: {
        requiresClientOrGuest: true // Solo para usuarios invitados o con rol 'cliente'
      }
    },
    {
      path: '/products/:id',
      name: 'ProductDetail',
      component: () => import('../views/ProductDetail.vue'),
      props: true // Pasar el parámetro 'id' como prop al componente
    },
    {
      path: '/fragrances',
      name: 'FragrancesCatalog',
      component: () => import('../views/FragrancesCatalog.vue')
    },
    {
      path: '/bag',
      name: 'Bag',
      component: () => import('../views/Bag.vue'),
      meta: {
        requiresClientOrGuest: true // Solo para usuarios invitados o con rol 'cliente'
      }
    },
    {
      path: '/cart',
      redirect: '/bag'
    },
    {
      path: '/checkouts',
      name: 'Checkouts',
      component: () => import('../views/Checkouts.vue'),
      meta: {
        requiresClientOrGuest: true // Solo para usuarios invitados o con rol 'cliente'
      }
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('../views/Orders.vue'),
      meta: {
        requiresAuth: true,
        requiresClientOrGuest: true // Solo para clientes autenticados
      }
    },
    {
      path: '/payment/success',
      name: 'PaymentSuccess',
      component: () => import('../views/PaymentSuccess.vue')
      // No requiere autenticación para invitados
    },
    {
      path: '/payment/failure',
      name: 'PaymentFailure',
      component: () => import('../views/PaymentFailure.vue')
      // No requiere autenticación para invitados
    },
    {
      path: '/payment/pending',
      name: 'PaymentPending',
      component: () => import('../views/PaymentPending.vue')
      // No requiere autenticación para invitados
    },
    {
      path: '/category/new',
      name: 'NewProducts',
      component: () => import('../views/CategoryDetail.vue'),
      props: { id: 'new' } // Pasar 'new' como prop especial
    },
    {
      path: '/category/discount',
      name: 'DiscountProducts', 
      component: () => import('../views/CategoryDetail.vue'),
      props: { id: 'discount' } // Pasar 'discount' como prop especial
    },
    {
      path: '/category/:id',
      name: 'CategoryDetail',
      component: () => import('../views/CategoryDetail.vue'),
      props: true // Pasar el parámetro 'id' como prop al componente
    },
    {
      path: '/wholesale',
      name: 'Wholesale',
      component: () => import('../views/Mayoristas.vue')
    },
    {
      path: '/ventas',
      name: 'VentasManual',
      component: () => import('../views/VentasManual.vue'),
      meta: {
        requiresAuth: true,
        requiresRole: ['comercial', 'admin']
      }
    },
    {
      path: '/pedidos-erp',
      name: 'PedidosERP',
      component: () => import('../views/PedidosERP.vue'),
      meta: {
        requiresAuth: true,
        requiresRole: ['comercial', 'produccion', 'admin']
      }
    },
    {
      path: '/logistica',
      name: 'LogisticaNecesidades',
      component: () => import('../views/LogisticaNecesidades.vue'),
      meta: {
        requiresAuth: true,
        requiresRole: ['logistica', 'admin']
      }
    },
    {
      path: '/cuentas-por-cobrar',
      name: 'CuentasPorCobrar',
      component: () => import('../views/CuentasPorCobrar.vue'),
      meta: {
        requiresAuth: true,
        requiresRole: ['comercial', 'admin']
      }
    },
    {
      path: '/editar-orden/:orderId',
      name: 'EditarOrden',
      component: () => import('../views/EditarOrden.vue'),
      props: true,
      meta: {
        requiresAuth: true,
        requiresRole: ['comercial', 'admin']
      }
    },
    {
      path: '/admin',
      component: () => import('../views/AdminPanel.vue'),
      meta: {
        requiresAuth: true,
        requiresAdmin: true
      },
      children: [
        {
          path: '',
          redirect: '/admin/dashboard'
        },
        {
          path: 'dashboard',
          name: 'AdminDashboard',
          component: () => import('../components/admin/AdminDashboard.vue')
        },
        {
          path: 'productos',
          name: 'AdminProducts',
          component: () => import('../components/admin/AdminProducts.vue')
        },
        {
          path: 'categorias',
          name: 'AdminCategories',
          component: () => import('../components/admin/AdminCategories.vue')
        },
        {
          path: 'casas',
          name: 'AdminHouses',
          component: () => import('../components/admin/AdminHouses.vue')
        },
        {
          path: 'fragancias',
          name: 'AdminFragrances',
          component: () => import('../components/admin/AdminFragrances.vue')
        },
        {
          path: 'usuarios',
          name: 'AdminUsers',
          component: () => import('../components/admin/AdminUsers.vue')
        },
        {
          path: 'banner',
          name: 'AdminBanner',
          component: () => import('../components/admin/AdminBanner.vue')
        },
        {
          path: 'nosotros',
          name: 'AdminAboutUs',
          component: () => import('../components/admin/AdminAboutUs.vue')
        },
        {
          path: 'ventas',
          name: 'AdminVentas',
          component: () => import('../components/admin/AdminVentas.vue')
        }
      ]
    },

  ]
})

// Precarga en segundo plano las vistas más visitadas cuando el navegador está libre.
// Así, al navegar, el código de la vista ya está descargado y el cambio es inmediato
// (sin esperar la descarga ni ver solo la barra de progreso). Se omite con el ahorro de
// datos activado o con conexiones muy lentas.
const vistasPrecargadas = [
  () => import('../views/CategoryDetail.vue'),
  () => import('../views/ProductDetail.vue'),
  () => import('../views/FragrancesCatalog.vue'),
  () => import('../views/Bag.vue'),
  () => import('../views/WishList.vue')
]

export function precargarVistas() {
  const conexion = navigator.connection
  if (conexion && (conexion.saveData || /(^|-)2g$/.test(conexion.effectiveType || ''))) return
  const cargar = () => vistasPrecargadas.forEach((importar) => importar().catch(() => {}))
  if ('requestIdleCallback' in window) requestIdleCallback(cargar, { timeout: 5000 })
  else setTimeout(cargar, 3000)
}

// Función para desplazarse al inicio de la página.
// Salto inmediato: al cambiar de vista no debe verse la página "subiendo".
function scrollToTop() {
  window.scrollTo(0, 0);
}


// Guardia global beforeEach para autenticación y autorización
router.beforeEach((to, from) => {
  // Limpiar timeout previo si existe
  if (loadingTimeout) {
    clearTimeout(loadingTimeout);
  }

  // Activar loader después de 150ms (evita flash en navegaciones rápidas)
  loadingTimeout = setTimeout(() => {
    isRouteLoading.value = true;
  }, 150);

  console.log(`🔐 [ROUTER GUARD] Navegando de ${from.path} a ${to.path}`);

  // Verificar si la ruta requiere ser cliente o invitado
  if (to.meta.requiresClientOrGuest) {
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');

    // Si hay usuario autenticado
    if (token && userData && userData !== 'undefined' && userData !== 'null') {
      try {
        const user = JSON.parse(userData);
        console.log(`🔐 [ROUTER GUARD] Verificando requiresClientOrGuest, usuario:`, { role: user?.role });

        // Si el usuario NO es 'cliente', bloquear acceso
        if (user?.role !== 'cliente') {
          console.log(`🔐 [ROUTER GUARD] ❌ Acceso denegado a ${to.path} - rol ${user?.role} no permitido (solo clientes e invitados)`);
          return { name: 'Home' };
        }
      } catch (error) {
        console.error('🔐 [ROUTER GUARD] ❌ Error parsing user data:', error);
      }
    }
    // Si no hay usuario (invitado), permitir acceso
    console.log(`🔐 [ROUTER GUARD] ✅ Acceso permitido a ${to.path} (cliente o invitado)`);
  }

  // Solo aplicar guards si la ruta requiere autenticación o es admin
  if (to.meta.requiresAuth || to.meta.requiresAdmin || to.meta.requiresRole) {
    // Verificar localStorage directamente sin usar el store fuera del contexto
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');

    console.log(`🔐 [ROUTER GUARD] Token exists: ${!!token}, User data exists: ${!!userData}`);

    if (!token || !userData || userData === 'undefined' || userData === 'null') {
      console.log(`🔐 [ROUTER GUARD] No hay token o usuario válido, redirigiendo a login`);
      if (to.meta.requiresAuth || to.meta.requiresAdmin || to.meta.requiresRole) {
        return { name: 'Login' };
      }
    }

    try {
      const user = JSON.parse(userData);
      console.log(`🔐 [ROUTER GUARD] Usuario parseado:`, { role: user?.role, email: user?.email });

      // Verificar si requiere admin
      if (to.meta.requiresAdmin && user?.role !== 'admin') {
        console.log(`🔐 [ROUTER GUARD] Requiere admin pero usuario es ${user?.role}, redirigiendo a home`);
        return { name: 'Home' };
      }

      // Verificar si requiere un rol específico
      if (to.meta.requiresRole) {
        const allowedRoles = Array.isArray(to.meta.requiresRole)
          ? to.meta.requiresRole
          : [to.meta.requiresRole];

        console.log(`🔐 [ROUTER GUARD] Roles permitidos:`, allowedRoles);
        console.log(`🔐 [ROUTER GUARD] Rol del usuario:`, user?.role);

        if (!allowedRoles.includes(user?.role)) {
          console.log(`🔐 [ROUTER GUARD] Rol ${user?.role} no está en roles permitidos, redirigiendo a home`);
          return { name: 'Home' };
        } else {
          console.log(`🔐 [ROUTER GUARD] ✅ Acceso permitido para rol ${user?.role}`);
        }
      }
    } catch (error) {
      console.error('🔐 [ROUTER GUARD] ❌ Error parsing user data:', error);
      if (to.meta.requiresAuth || to.meta.requiresAdmin || to.meta.requiresRole) {
        return { name: 'Login' };
      }
    }
  }

  console.log(`🔐 [ROUTER GUARD] ✅ Permitiendo navegación a ${to.path}`);
  return true;
});

// Guardia global afterEach para ejecutar scrollToTop en cada cambio de ruta
router.afterEach(() => {
  // Limpiar timeout y desactivar loader
  if (loadingTimeout) {
    clearTimeout(loadingTimeout);
    loadingTimeout = null;
  }
  isRouteLoading.value = false;

  scrollToTop();
});

export default router
