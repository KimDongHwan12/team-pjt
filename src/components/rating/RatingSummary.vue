<script setup>
import {
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import {
  RATING_CHANGED_EVENT,
  RATING_STORAGE_KEY,
} from '../../constants/ratings'

import {
  getPlaceRatingSummary,
} from '../../services/ratingService'

const props = defineProps({
  poiId: {
    type: String,
    required: true,
  },

  compact: {
    type: Boolean,
    default: false,
  },
})

const summary = ref({
  average: null,
  count: 0,
})

const loadSummary = () => {
  summary.value =
    getPlaceRatingSummary(props.poiId)
}

const handleStorageChange = (event) => {
  if (
    event.key === RATING_STORAGE_KEY ||
    event.key === null
  ) {
    loadSummary()
  }
}

watch(
  () => props.poiId,
  loadSummary,
  {
    immediate: true,
  },
)

onMounted(() => {
  window.addEventListener(
    RATING_CHANGED_EVENT,
    loadSummary,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    RATING_CHANGED_EVENT,
    loadSummary,
  )

  window.removeEventListener(
    'storage',
    handleStorageChange,
  )
})
</script>

<template>
  <div
    class="rating-summary"
    :class="{
      'rating-summary--compact': compact,
    }"
    aria-live="polite"
  >
    <div class="rating-summary__value">
      <span
        class="rating-summary__star"
        aria-hidden="true"
      >
        ★
      </span>

      <template v-if="summary.count">
        <strong>
          {{ summary.average.toFixed(1) }}
        </strong>

        <span>
          {{ summary.count }}개
        </span>
      </template>

      <span v-else>
        아직 별점 없음
      </span>
    </div>

    <small v-if="!compact">
      이 브라우저에서 기록한 별점
    </small>
  </div>
</template>