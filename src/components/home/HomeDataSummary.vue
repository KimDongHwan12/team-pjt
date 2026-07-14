<script setup>
defineProps({
  items: {
    type: Array,
    default() {
      return []
    },
  },

  isLoading: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <section
    class="home-summary-grid"
    aria-label="서비스 데이터 요약"
  >
    <article
      v-for="item in items"
      :key="item.label"
      class="home-summary-card"
    >
      <div
        class="home-summary-card__icon"
        :class="item.iconClass"
        aria-hidden="true"
      >
        {{ item.icon }}
      </div>

      <div>
        <span>{{ item.label }}</span>

        <strong v-if="!isLoading">
          {{ item.value }}
        </strong>

        <span
          v-else
          class="home-summary-card__skeleton"
        ></span>

        <small>{{ item.description }}</small>
      </div>
    </article>
  </section>
</template>