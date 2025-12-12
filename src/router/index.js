import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'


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
      component: () => import('../views/WishList.vue')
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
      path: '/fragrances/:id',
      name: 'FragranceDetail',
      component: () => import('../views/FragranceDetail.vue'),
      props: true
    },
    {
      path: '/bag',
      name: 'Bag',
      component: () => import('../views/Bag.vue')
    },
    {
      path: '/cart',
      redirect: '/bag'
    },
    {
      path: '/checkouts',
      name: 'Checkouts',
      component: () => import('../views/Checkouts.vue')
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('../views/Orders.vue'),
      meta: {
        requiresAuth: true
      }
    },
    {
      path: '/payment/success',
      name: 'PaymentSuccess',
      component: () => import('../views/PaymentSuccess.vue'),
      meta: {
        requiresAuth: true
      }
    },
    { 
      path: '/payment/failure',
      name: 'PaymentFailure',
      component: () => import('../views/PaymentFailure.vue'),
      meta: {
        requiresAuth: true
      }
    },
    {
      path: '/payment/pending',
      name: 'PaymentPending',
      component: () => import('../views/PaymentPending.vue'),
      meta: {
        requiresAuth: true
      }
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
        }
      ]
    },

  ]
})

// Función para desplazarse al inicio de la página
function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}


// Guardia global beforeEach para autenticación y autorización
router.beforeEach((to) => {
  // Solo aplicar guards si la ruta requiere autenticación o es admin
  if (to.meta.requiresAuth || to.meta.requiresAdmin) {
    // Verificar localStorage directamente sin usar el store fuera del contexto
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData || userData === 'undefined' || userData === 'null') {
      if (to.meta.requiresAuth) {
        return { name: 'Login' };
      }
    }
    
    try {
      const user = JSON.parse(userData);
      
      if (to.meta.requiresAdmin && user?.role !== 'admin') {
        return { name: 'Home' };
      }
    } catch (error) {
      console.error('Error parsing user data:', error);
      if (to.meta.requiresAuth) {
        return { name: 'Login' };
      }
    }
  }
  
  return true;
});

// Guardia global afterEach para ejecutar scrollToTop en cada cambio de ruta
router.afterEach(() => {
  scrollToTop();
});

export default router
