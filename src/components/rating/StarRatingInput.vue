<script setup>
import {
  computed,
  ref,
} from 'vue'

import {
  RATING_MAX_VALUE,
  RATING_MIN_VALUE,
} from '../../constants/ratings'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 0,
  },

  disabled: {
    type: Boolean,
    default: false,
  },

  label: {
    type: String,
    default: '장소 별점',
  },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
])

const hoveredValue = ref(0)

const ratingValues = Array.from(
  {
    length:
      RATING_MAX_VALUE -
      RATING_MIN_VALUE +
      1,
  },

  (_, index) => {
    return RATING_MIN_VALUE + index
  },
)

const normalizedValue = computed(() => {
  const value = Number(
    props.modelValue,
  )

  if (
    !Number.isInteger(value) ||
    value < RATING_MIN_VALUE ||
    value > RATING_MAX_VALUE
  ) {
    return 0
  }

  return value
})

const displayValue = computed(() => {
  return (
    hoveredValue.value ||
    normalizedValue.value
  )
})

const selectedLabel = computed(() => {
  if (!displayValue.value) {
    return '별점을 선택해 주세요.'
  }

  return `${displayValue.value}점 선택`
})

const selectRating = (value) => {
  if (props.disabled) {
    return
  }

  emit('update:modelValue', value)
  emit('change', value)
}

const handleKeydown = (event) => {
  if (props.disabled) {
    return
  }

  const currentValue =
    normalizedValue.value ||
    RATING_MIN_VALUE

  let nextValue = currentValue

  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      nextValue = Math.min(
        RATING_MAX_VALUE,
        currentValue + 1,
      )
      break

    case 'ArrowLeft':
    case 'ArrowDown':
      nextValue = Math.max(
        RATING_MIN_VALUE,
        currentValue - 1,
      )
      break

    case 'Home':
      nextValue = RATING_MIN_VALUE
      break

    case 'End':
      nextValue = RATING_MAX_VALUE
      break

    default:
      return
  }

  event.preventDefault()
  selectRating(nextValue)
}
</script>

<template>
  <div
    class="star-rating-input"
    :class="{
      'star-rating-input--disabled':
        disabled,
    }"
    role="radiogroup"
    :aria-label="label"
    @mouseleave="hoveredValue = 0"
  >
    <div class="star-rating-input__stars">
      <button
        v-for="value in ratingValues"
        :key="value"
        type="button"
        class="star-rating-input__button"
        :class="{
          'star-rating-input__button--active':
            value <= displayValue,
        }"
        role="radio"
        :aria-checked="
          normalizedValue === value
        "
        :aria-label="`${value}점`"
        :disabled="disabled"
        @mouseenter="
          hoveredValue = value
        "
        @focus="
          hoveredValue = value
        "
        @blur="
          hoveredValue = 0
        "
        @keydown="handleKeydown"
        @click="selectRating(value)"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <path
            d="m12 2.8 2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92L12 2.8Z"
          />
        </svg>
      </button>
    </div>

    <p
      class="star-rating-input__label"
      aria-live="polite"
    >
      {{ selectedLabel }}
    </p>
  </div>
</template>