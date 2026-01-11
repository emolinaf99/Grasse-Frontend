<script setup>
import { ref } from 'vue'
import mensajeNotificacionFront from '@/js/mensajeNotificacionFront.js'

// Form data
const formData = ref({
  contact_name: '',
  email: '',
  phone: '',
  city: '',
  social_media: '',
  message: ''
})

const loading = ref(false)
const submitted = ref(false)

// Validate email
const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

// Handle form submission
const handleSubmit = async () => {
  // Validation
  if (!formData.value.contact_name || !formData.value.email || !formData.value.phone) {
    mensajeNotificacionFront('Por favor completa todos los campos obligatorios', 0)
    return
  }

  if (!validateEmail(formData.value.email)) {
    mensajeNotificacionFront('Por favor ingresa un correo electrónico válido', 0)
    return
  }

  loading.value = true

  try {
    const response = await fetch('/api/mayoristas/solicitud', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(formData.value)
    })

    const data = await response.json()

    if (response.ok) {
      mensajeNotificacionFront('¡Solicitud enviada exitosamente! Nos pondremos en contacto pronto.', 1)
      submitted.value = true
      // Reset form
      formData.value = {
        contact_name: '',
        email: '',
        phone: '',
        city: '',
        social_media: '',
        message: ''
      }
    } else {
      mensajeNotificacionFront(data.message || 'Error al enviar la solicitud', 0)
    }
  } catch (error) {
    console.error('Error:', error)
    mensajeNotificacionFront('Error al enviar la solicitud. Por favor intenta de nuevo.', 0)
  } finally {
    loading.value = false
  }
}

// Scroll to contact form
const scrollToContact = () => {
  const contactSection = document.querySelector('.mayoristasContactSection')
  if (contactSection) {
    contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// Benefits data - Modelo de revendedor sin inventario
const benefits = [
  {
    icon: 'fa-box-open',
    title: 'Sin Inventario',
    description: 'Tú generas la venta, nosotros preparamos y enviamos directamente al cliente final'
  },
  {
    icon: 'fa-percent',
    title: 'Comisiones Atractivas',
    description: 'Gana una comisión por cada venta al cumplir el mínimo mensual de 6 productos'
  },
  {
    icon: 'fa-palette',
    title: 'Kit de Mostrario',
    description: 'Inicia con un kit de muestra para que tus clientes conozcan las fragancias'
  },
  {
    icon: 'fa-truck-fast',
    title: 'Envío Directo',
    description: 'Enviamos a la dirección de tu cliente con tu nombre como remitente'
  },
  {
    icon: 'fa-shield-check',
    title: 'Sin Riesgo',
    description: 'No necesitas invertir en stock, solo vendes y nosotros nos encargamos del resto'
  },
  {
    icon: 'fa-headset',
    title: 'Soporte Continuo',
    description: 'Asesoría personalizada para ayudarte a crecer tus ventas'
  }
]

// How it works steps
const howItWorks = [
  {
    step: '1',
    title: 'Adquiere tu Mostrario',
    description: 'Compra el kit de muestra inicial para que tus clientes puedan oler las fragancias'
  },
  {
    step: '2',
    title: 'Genera Ventas',
    description: 'Promociona los productos y recibe pedidos de tus clientes'
  },
  {
    step: '3',
    title: 'Registra el Pedido',
    description: 'Ingresa el pedido en nuestra plataforma con los datos de envío del cliente'
  },
  {
    step: '4',
    title: 'Nosotros Enviamos',
    description: 'Preparamos el producto y lo enviamos directamente al cliente final'
  },
  {
    step: '5',
    title: 'Recibe tu Comisión',
    description: 'Al final del mes, liquidamos tu comisión por todas las ventas realizadas'
  }
]
</script>

<template>
  <div class="mayoristasView" style="margin-top: 6rem; width: 100%;">
    <!-- Hero Section -->
    <section class="mayoristasHero" style="background: linear-gradient(135deg, #2C2C2C 0%, #6B6B6B 100%); padding: 5rem 2rem; min-height: 400px; display: flex; align-items: center; justify-content: center;">
      <div style="max-width: 800px; margin: 0 auto; text-align: center;">
        <h1 style="color: white; font-size: 2.5rem; margin-bottom: 1.5rem; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase; line-height: 1.2;">SÉ REVENDEDOR GRASSE</h1>
        <p style="color: white; font-size: 1.125rem; line-height: 1.6; font-weight: 300; opacity: 0.95;">
          Genera ingresos vendiendo fragancias premium sin necesidad de inventario. Tú vendes, nosotros enviamos.
        </p>
      </div>
    </section>

    <!-- Benefits Grid -->
    <section class="benefitsSection">
      <div class="container">
        <h2 class="sectionTitle">BENEFICIOS PARA REVENDEDORES</h2>
        <p class="sectionSubtitle">
          Descubre las ventajas de nuestro modelo sin inventario
        </p>

        <div class="benefitsGrid">
          <div v-for="(benefit, index) in benefits" :key="index" class="benefitCard">
            <div class="benefitIcon">
              <i class="fa-solid" :class="benefit.icon"></i>
            </div>
            <h3 class="benefitTitle">{{ benefit.title }}</h3>
            <p class="benefitDescription">{{ benefit.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works Section -->
    <section class="howItWorksSection">
      <div class="container">
        <h2 class="sectionTitle">¿CÓMO FUNCIONA?</h2>
        <p class="sectionSubtitle">
          Un proceso simple para que empieces a generar ingresos
        </p>

        <div class="stepsGrid">
          <div v-for="(step, index) in howItWorks" :key="index" class="stepCard">
            <div class="stepNumber">{{ step.step }}</div>
            <h3 class="stepTitle">{{ step.title }}</h3>
            <p class="stepDescription">{{ step.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Requirements Section -->
    <section class="requirementsSection">
      <div class="container">
        <h2 class="sectionTitle">REQUISITOS</h2>
        <p class="sectionSubtitle">
          Condiciones para convertirte en revendedor autorizado
        </p>

        <div class="requirementsList">
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Adquirir el kit de mostrario inicial para mostrar las fragancias</span>
          </div>
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Venta mínima de 6 productos al mes para recibir comisión</span>
          </div>
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Compromiso con la calidad y presentación de los productos</span>
          </div>
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Disponibilidad para recibir asesoría y capacitación</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Contact Form Section -->
    <section class="contactSection mayoristasContactSection">
      <div class="container">
        <h2 class="sectionTitle">SOLICITA INFORMACIÓN</h2>
        <p class="sectionSubtitle">
          Completa el formulario y nos pondremos en contacto contigo
        </p>

        <form @submit.prevent="handleSubmit" class="contactForm">
          <div class="formRow">
            <div class="formGroup">
              <label for="contact_name">Nombre Completo *</label>
              <input
                id="contact_name"
                v-model="formData.contact_name"
                type="text"
                placeholder="Tu nombre completo"
                required
              />
            </div>

            <div class="formGroup">
              <label for="email">Correo Electrónico *</label>
              <input
                id="email"
                v-model="formData.email"
                type="email"
                placeholder="correo@ejemplo.com"
                required
              />
            </div>
          </div>

          <div class="formRow">
            <div class="formGroup">
              <label for="phone">Teléfono / WhatsApp *</label>
              <input
                id="phone"
                v-model="formData.phone"
                type="tel"
                placeholder="3001234567"
                required
              />
            </div>

            <div class="formGroup">
              <label for="city">Ciudad</label>
              <input
                id="city"
                v-model="formData.city"
                type="text"
                placeholder="Ciudad donde resides"
              />
            </div>
          </div>

          <div class="formRow">
            <div class="formGroup">
              <label for="social_media">Instagram / TikTok / Facebook (opcional)</label>
              <input
                id="social_media"
                v-model="formData.social_media"
                type="text"
                placeholder="@tu_usuario o enlace a tu perfil"
              />
            </div>
          </div>

          <div class="formGroup fullWidth">
            <label for="message">Mensaje Adicional</label>
            <textarea
              id="message"
              v-model="formData.message"
              rows="5"
              placeholder="Cuéntanos más sobre tu negocio y tus necesidades..."
            ></textarea>
          </div>

          <button type="submit" class="submitBtn" :disabled="loading">
            <span v-if="!loading">Enviar Solicitud</span>
            <span v-else>Enviando...</span>
            <i v-if="!loading" class="fa-solid fa-paper-plane"></i>
            <div v-else class="spinner"></div>
          </button>
        </form>

        <div v-if="submitted" class="successMessage">
          <i class="fa-solid fa-circle-check"></i>
          <p>¡Gracias por tu interés! Revisaremos tu solicitud y nos pondremos en contacto contigo pronto.</p>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="ctaSection">
      <div class="container">
        <h2 class="ctaTitle">¿LISTO PARA EMPEZAR?</h2>
        <p class="ctaText">
          Comienza a generar ingresos vendiendo fragancias premium sin preocuparte por inventarios ni envíos
        </p>
        <button class="ctaBtn" @click="scrollToContact">
          Quiero ser Revendedor
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </section>
  </div>
</template>

<style src="../assets/css/views/Mayoristas.css"></style>
