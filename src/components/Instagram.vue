<script setup>
import { onMounted } from 'vue';

onMounted(() => {
  // cargamos el script de instagram y lo agregamos al body
  const script = document.createElement('script');
  script.src = 'https://static.elfsight.com/platform/platform.js';
  script.defer = true;
  script.setAttribute('data-use-service-core', '');

  document.body.appendChild(script);
});
</script>

<template>
  <section class="instagramSection">
    <div class="instagramHeader">
      <h2 v-lines="{ scroll: true }" class="instagramTitle">SÍGUENOS EN INSTAGRAM</h2>
      <p class="instagramSubtitle">@perfumesgrassecol</p>
    </div>

    <div class="instagramWidget">
      <div class="elfsight-app-f1fd211d-6edf-475a-9e67-587e8ca1d833" data-elfsight-app-lazy></div>
    </div>
  </section>
</template>

<style scoped>
/* Color variables from UX-DESIGN-GUIDE.md */
.instagramSection {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-white: #FFFFFF;

  background: var(--color-white);
  padding: 3rem 1rem;
}

.instagramHeader {
  text-align: center;
  margin-bottom: 2.5rem;
}

.instagramTitle {
  font-size: 1.5rem;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-dark);
  margin: 0 0 0.75rem 0;
}

.instagramSubtitle {
  font-size: 1rem;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
  font-weight: 300;
  color: var(--color-medium);
  margin: 0;
}

.instagramWidget {
  max-width: 1280px;
  margin: 0 auto;
}

/* TABLET */
@media (min-width: 768px) {
  .instagramSection {
    padding: 4rem 2rem;
  }

  .instagramHeader {
    margin-bottom: 3rem;
  }

  .instagramTitle {
    font-size: 1.75rem;
    margin-bottom: 1rem;
  }

  .instagramSubtitle {
    font-size: 1.125rem;
  }
}

/* DESKTOP */
@media (min-width: 1280px) {
  .instagramSection {
    padding: 5rem 2rem;
  }

  .instagramTitle {
    font-size: 2rem;
  }

  .instagramSubtitle {
    font-size: 1.25rem;
  }
}
</style>
