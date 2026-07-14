<script setup>
defineProps({
  modelValue: {
    type: Number,
    default: 0,
  },

  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'update:modelValue',
])

const ratingValues = [
  1,
  2,
  3,
  4,
  5,
]

const selectRating = (rating) => {
  emit('update:modelValue', rating)
}
</script>

<template>
  <div
    class="star-rating-input"
    role="group"
    aria-label="별점 선택"
  >
    <button
      v-for="rating in ratingValues"
      :key="rating"
      type="button"
      class="star-rating-input__button"
      :class="{
        'star-rating-input__button--selected':
          rating <= modelValue,
      }"
      :aria-label="`${rating}점 선택`"
      :aria-pressed="rating === modelValue"
      :disabled="disabled"
      @click="selectRating(rating)"
    >
      <span aria-hidden="true">★</span>
    </button>

    <strong
      v-if="modelValue"
      class="star-rating-input__value"
    >
      {{ modelValue }}점
    </strong>
  </div>
</template>