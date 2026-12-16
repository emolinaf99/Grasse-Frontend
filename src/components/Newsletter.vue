<script setup>
import { ref } from 'vue';
import mensajeNotificacionFront from '../js/mensajeNotificacionFront.js';

const email = ref('');
const loading = ref(false);
const subscribed = ref(false);

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const handleSubscribe = async () => {
  // Validación básica
  if (!email.value.trim()) {
    mensajeNotificacionFront('Por favor ingresa tu correo electrónico', 'error');
    return;
  }

  if (!validateEmail(email.value)) {
    mensajeNotificacionFront('Por favor ingresa un correo electrónico válido', 'error');
    return;
  }

  loading.value = true;

  try {
    const response = await fetch('/api/newsletter/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email: email.value })
    });

    const data = await response.json();

    if (response.ok) {
      subscribed.value = true;
      email.value = '';
      mensajeNotificacionFront(data.message || '¡Te has suscrito exitosamente!', 'success');
    } else {
      mensajeNotificacionFront(data.message || 'Error al suscribirse', 'error');
    }
  } catch (error) {
    console.error('Error al suscribirse:', error);
    mensajeNotificacionFront('Error de conexión. Inténtalo de nuevo.', 'error');
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <section class="newsletter">
    <div class="newsletterContainer">
      <div class="newsletterContent">
        <h2 v-lines="{ scroll: true }" class="newsletterTitle">ÚNETE A NUESTRA COMUNIDAD</h2>
        <p class="newsletterSubtitle">
          Recibe noticias sobre nuevas fragancias y ofertas exclusivas
        </p>
      </div>

      <div v-if="!subscribed" class="newsletterForm">
        <div class="inputGroup">
          <input
            v-model="email"
            type="email"
            placeholder="Tu correo electrónico"
            class="newsletterInput"
            @keyup.enter="handleSubscribe"
            :disabled="loading"
          />
          <button
            @click="handleSubscribe"
            class="newsletterButton"
            :disabled="loading"
          >
            {{ loading ? 'Suscribiendo...' : 'Suscribirse' }}
          </button>
        </div>
      </div>

      <div v-else class="newsletterSuccess">
        <i class="fa-solid fa-check-circle"></i>
        <p>¡Gracias por suscribirte! Pronto recibirás noticias de nosotros.</p>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/Newsletter.css"></style>
