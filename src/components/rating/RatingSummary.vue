<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import {
  RATING_CHANGED_EVENT,
  RATING_MAX_VALUE,
  RATING_STORAGE_KEY,
} from '../../constants/ratings'

import {
  getPlaceRatingSummary,
} from '../../services/ratingService'

const props = defineProps({
  poiId: {
    type: [
      String,
      Number,
    ],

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

const normalizedPoiId = computed(() => {
  return String(
    props.poiId ?? '',
  ).trim()
})

const averageText = computed(() => {
  const average = Number(
    summary.value.average,
  )

  return Number.isFinite(average)
    ? average.toFixed(1)
    : '-'
})

const filledStarCount = computed(() => {
  const average = Number(
    summary.value.average,
  )

  if (!Number.isFinite(average)) {
    return 0
  }

  return Math.round(average)
})

const summaryLabel = computed(() => {
  if (!summary.value.count) {
    return '이 브라우저에 등록된 별점이 없습니다.'
  }

  return [
    `평균 ${averageText.value}점`,
    `평가 ${summary.value.count}개`,
  ].join(', ')
})

const refreshSummary = () => {
  if (!normalizedPoiId.value) {
    summary.value = {
      average: null,
      count: 0,
    }

    return
  }

  try {
    summary.value =
      getPlaceRatingSummary(
        normalizedPoiId.value,
      )
  } catch (error) {
    console.error(
      '장소 별점 요약을 불러오지 못했습니다.',
      error,
    )

    summary.value = {
      average: null,
      count: 0,
    }
  }
}

const handleStorageChange = (event) => {
  if (
    event.key &&
    event.key !== RATING_STORAGE_KEY
  ) {
    return
  }

  refreshSummary()
}

watch(
  normalizedPoiId,
  refreshSummary,
  {
    immediate: true,
  },
)

onMounted(() => {
  window.addEventListener(
    RATING_CHANGED_EVENT,
    refreshSummary,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    RATING_CHANGED_EVENT,
    refreshSummary,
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
      'rating-summary--compact':
        compact,
      'rating-summary--empty':
        !summary.count,
    }"
    role="img"
    :aria-label="summaryLabel"
  >
    <div
      class="rating-summary__stars"
      aria-hidden="true"
    >
      <svg
        v-for="index in RATING_MAX_VALUE"
        :key="index"
        viewBox="0 0 24 24"
        :class="{
          'rating-summary__star--filled':
            index <= filledStarCount,
        }"
      >
        <path
          d="m12 2.8 2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92L12 2.8Z"
        />
      </svg>
    </div>

    <strong class="rating-summary__value">
      {{ averageText }}
    </strong>

    <span class="rating-summary__count">
      {{
        summary.count
          ? `평가 ${summary.count}개`
          : '평가 없음'
      }}
    </span>

    <small class="rating-summary__source">
      현재 브라우저
    </small>
  </div>
</template>