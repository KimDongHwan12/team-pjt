<script setup>
defineProps({
  as: {
    type: String,
    default: 'section',
  },

  padded: {
    type: Boolean,
    default: true,
  },

  elevated: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <component
    :is="as"
    class="dashboard-card"
    :class="{
      'dashboard-card--padded': padded,
      'dashboard-card--elevated': elevated,
    }"
  >
    <slot />
  </component>
</template>