<script setup>
defineProps({
  eyebrow: {
    type: String,
    default: '',
  },

  title: {
    type: String,
    required: true,
  },

  description: {
    type: String,
    default: '',
  },

  linkTo: {
    type: [
      String,
      Object,
    ],
    default: '',
  },

  linkLabel: {
    type: String,
    default: '더보기',
  },
})
</script>

<template>
  <header class="dashboard-section-header">
    <div class="dashboard-section-header__copy">
      <p
        v-if="eyebrow"
        class="dashboard-section-header__eyebrow"
      >
        {{ eyebrow }}
      </p>

      <h2>{{ title }}</h2>

      <p
        v-if="description"
        class="dashboard-section-header__description"
      >
        {{ description }}
      </p>
    </div>

    <RouterLink
      v-if="linkTo"
      :to="linkTo"
      class="dashboard-section-header__link"
    >
      {{ linkLabel }}

      <span aria-hidden="true">→</span>
    </RouterLink>
  </header>
</template>