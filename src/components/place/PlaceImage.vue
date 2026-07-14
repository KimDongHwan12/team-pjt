<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  src: {
    type: String,
    default: '',
  },

  alt: {
    type: String,
    default: '장소 이미지',
  },

  loading: {
    type: String,
    default: 'lazy',
  },
})

const fallbackImage = '/images/place-placeholder.svg'

const displaySrc = ref(props.src || fallbackImage)

watch(
  () => props.src,
  (nextSrc) => {
    displaySrc.value = nextSrc || fallbackImage
  },
)

const handleImageError = () => {
  if (displaySrc.value !== fallbackImage) {
    displaySrc.value = fallbackImage
  }
}
</script>

<template>
  <img
    :src="displaySrc"
    :alt="alt"
    :loading="loading"
    decoding="async"
    @error="handleImageError"
  />
</template>