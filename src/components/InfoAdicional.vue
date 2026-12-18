<script setup>
</script>

<template>
  <section class="infoSection">
    <div v-reveal="{ children: '.infoCard', y: 40, stagger: 0.12 }" class="infoContainer">
      <!-- Envío Nacional -->
      <div class="infoCard">
        <div class="infoIcon">
          <i class="fa-solid fa-truck-fast"></i>
        </div>
        <h3 class="infoTitle">ENVÍO NACIONAL</h3>
        <p class="infoDescription">
          Enviamos a todas las ciudades de Colombia. Llegada en 1-4 días a ciudades principales.
        </p>
      </div>

      <!-- Pago Seguro -->
      <div class="infoCard">
        <div class="infoIcon">
          <i class="fa-solid fa-shield-halved"></i>
        </div>
        <h3 class="infoTitle">PAGO SEGURO</h3>
        <p class="infoDescription">
          Certificación SSL. Acepta tarjetas, PSE, Nequi, Daviplata.
        </p>
      </div>

      <!-- Bajo Pedido -->
      <div class="infoCard">
        <div class="infoIcon">
          <i class="fa-solid fa-flask"></i>
        </div>
        <h3 class="infoTitle">BAJO PEDIDO</h3>
        <p class="infoDescription">
          Cada producto se elabora al momento para garantizar máxima frescura.
        </p>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/InfoAdicional.css"></style>
