<script setup>
import { ref } from 'vue'
import mensajeNotificacionFront from '@/js/mensajeNotificacionFront.js'

// Form data
const formData = ref({
  company_name: '',
  contact_name: '',
  email: '',
  phone: '',
  city: '',
  business_type: '',
  estimated_volume: '',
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
  if (!formData.value.company_name || !formData.value.contact_name ||
      !formData.value.email || !formData.value.phone) {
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
        company_name: '',
        contact_name: '',
        email: '',
        phone: '',
        city: '',
        business_type: '',
        estimated_volume: '',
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

// Benefits data
const benefits = [
  {
    icon: 'fa-tags',
    title: 'Precios Especiales',
    description: 'Descuentos exclusivos por volumen de compra para mayoristas'
  },
  {
    icon: 'fa-boxes-stacked',
    title: 'Pedidos Mínimos',
    description: 'Cantidades mínimas accesibles para iniciar tu negocio'
  },
  {
    icon: 'fa-truck-fast',
    title: 'Envíos Prioritarios',
    description: 'Despachos rápidos a todo el país con seguimiento'
  },
  {
    icon: 'fa-headset',
    title: 'Asesoría Personalizada',
    description: 'Acompañamiento constante para hacer crecer tu negocio'
  },
  {
    icon: 'fa-certificate',
    title: 'Productos de Calidad',
    description: 'Fragancias inspiradas en marcas premium con garantía'
  },
  {
    icon: 'fa-handshake',
    title: 'Alianza Comercial',
    description: 'Construye un negocio rentable con nuestro respaldo'
  }
]
</script>

<template>
  <div class="mayoristasView" style="margin-top: 6rem; width: 100%;">
    <!-- Hero Section -->
    <section class="mayoristasHero" style="background: linear-gradient(135deg, #2C2C2C 0%, #6B6B6B 100%); padding: 5rem 2rem; min-height: 400px; display: flex; align-items: center; justify-content: center;">
      <div style="max-width: 800px; margin: 0 auto; text-align: center;">
        <h1 style="color: white; font-size: 2.5rem; margin-bottom: 1.5rem; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase; line-height: 1.2;">VENTA AL POR MAYOR</h1>
        <p style="color: white; font-size: 1.125rem; line-height: 1.6; font-weight: 300; opacity: 0.95;">
          Únete a nuestra red de distribuidores y haz crecer tu negocio con fragancias de calidad premium
        </p>
      </div>
    </section>

    <!-- Benefits Grid -->
    <section class="benefitsSection">
      <div class="container">
        <h2 class="sectionTitle">BENEFICIOS PARA MAYORISTAS</h2>
        <p class="sectionSubtitle">
          Descubre las ventajas de trabajar con Grasse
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

    <!-- Requirements Section -->
    <section class="requirementsSection">
      <div class="container">
        <h2 class="sectionTitle">REQUISITOS</h2>
        <p class="sectionSubtitle">
          Condiciones para convertirte en distribuidor autorizado
        </p>

        <div class="requirementsList">
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Contar con establecimiento comercial o negocio establecido</span>
          </div>
          <div class="requirementItem">
            <i class="fa-solid fa-check-circle"></i>
            <span>Capacidad de compra mínima mensual</span>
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
              <label for="company_name">Nombre de la Empresa *</label>
              <input
                id="company_name"
                v-model="formData.company_name"
                type="text"
                placeholder="Nombre de tu empresa o negocio"
                required
              />
            </div>

            <div class="formGroup">
              <label for="contact_name">Nombre del Contacto *</label>
              <input
                id="contact_name"
                v-model="formData.contact_name"
                type="text"
                placeholder="Tu nombre completo"
                required
              />
            </div>
          </div>

          <div class="formRow">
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

            <div class="formGroup">
              <label for="phone">Teléfono *</label>
              <input
                id="phone"
                v-model="formData.phone"
                type="tel"
                placeholder="3001234567"
                required
              />
            </div>
          </div>

          <div class="formRow">
            <div class="formGroup">
              <label for="city">Ciudad</label>
              <input
                id="city"
                v-model="formData.city"
                type="text"
                placeholder="Ciudad donde opera tu negocio"
              />
            </div>

            <div class="formGroup">
              <label for="business_type">Tipo de Negocio</label>
              <select id="business_type" v-model="formData.business_type">
                <option value="">Selecciona una opción</option>
                <option value="Tienda física">Tienda física</option>
                <option value="Tienda online">Tienda online</option>
                <option value="Distribuidor">Distribuidor</option>
                <option value="Boutique">Boutique</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
          </div>

          <div class="formRow">
            <div class="formGroup">
              <label for="estimated_volume">Volumen Estimado de Compra Mensual</label>
              <select id="estimated_volume" v-model="formData.estimated_volume">
                <option value="">Selecciona un rango</option>
                <option value="10-50 unidades">10-50 unidades</option>
                <option value="50-100 unidades">50-100 unidades</option>
                <option value="100-200 unidades">100-200 unidades</option>
                <option value="Más de 200 unidades">Más de 200 unidades</option>
              </select>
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
          Únete a nuestra red de distribuidores y lleva fragancias de calidad premium a tus clientes
        </p>
        <button class="ctaBtn" @click="scrollToContact">
          Solicitar Información
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </section>
  </div>
</template>

<style src="../assets/css/views/Mayoristas.css"></style>
