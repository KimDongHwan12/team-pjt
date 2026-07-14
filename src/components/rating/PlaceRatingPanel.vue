<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import StarRatingInput from './StarRatingInput.vue'
import RatingSummary from './RatingSummary.vue'

import {
  RATING_CHANGED_EVENT,
  RATING_COMMENT_MAX_LENGTH,
  RATING_STORAGE_KEY,
} from '../../constants/ratings'

import {
  addPlaceRating,
  getPlaceRatings,
} from '../../services/ratingService'

import {
  formatDateTime,
} from '../../utils/date'

const props = defineProps({
  poiId: {
    type: String,
    required: true,
  },

  placeTitle: {
    type: String,
    default: '선택한 장소',
  },
})

const selectedRating = ref(0)
const comment = ref('')
const recentRatings = ref([])

const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const remainingCommentLength = computed(() => {
  return (
    RATING_COMMENT_MAX_LENGTH -
    comment.value.length
  )
})

const loadRatings = () => {
  recentRatings.value =
    getPlaceRatings(props.poiId).slice(0, 5)
}

const resetMessages = () => {
  errorMessage.value = ''
  successMessage.value = ''
}

const submitRating = () => {
  resetMessages()

  if (!selectedRating.value) {
    errorMessage.value =
      '1점부터 5점까지 별점을 선택해 주세요.'

    return
  }

  isSubmitting.value = true

  try {
    addPlaceRating({
      poiId: props.poiId,
      rating: selectedRating.value,
      comment: comment.value,
    })

    successMessage.value =
      `${props.placeTitle}에 ${selectedRating.value}점이 기록되었습니다.`

    selectedRating.value = 0
    comment.value = ''

    loadRatings()
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : '별점을 저장하지 못했습니다.'
  } finally {
    isSubmitting.value = false
  }
}

const handleStorageChange = (event) => {
  if (
    event.key === RATING_STORAGE_KEY ||
    event.key === null
  ) {
    loadRatings()
  }
}

watch(
  () => props.poiId,
  () => {
    selectedRating.value = 0
    comment.value = ''
    resetMessages()
    loadRatings()
  },
  {
    immediate: true,
  },
)

onMounted(() => {
  window.addEventListener(
    RATING_CHANGED_EVENT,
    loadRatings,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    RATING_CHANGED_EVENT,
    loadRatings,
  )

  window.removeEventListener(
    'storage',
    handleStorageChange,
  )
})
</script>

<template>
  <section class="place-rating-panel">
    <div class="place-rating-panel__header">
      <div>
        <p class="eyebrow">
          BROWSER RATING
        </p>

        <h2>이 장소는 어땠나요?</h2>

        <p>
          별점은 서버가 아닌 현재 브라우저에만
          저장됩니다.
        </p>
      </div>

      <RatingSummary :poi-id="poiId" />
    </div>

    <form
      class="place-rating-form"
      @submit.prevent="submitRating"
    >
      <div class="place-rating-form__field">
        <label>별점 선택</label>

        <StarRatingInput
          v-model="selectedRating"
          :disabled="isSubmitting"
        />
      </div>

      <div class="place-rating-form__field">
        <div class="place-rating-form__label-row">
          <label for="place-rating-comment">
            선택 의견
          </label>

          <span>
            {{ remainingCommentLength }}자 남음
          </span>
        </div>

        <textarea
          id="place-rating-comment"
          v-model="comment"
          rows="3"
          :maxlength="
            RATING_COMMENT_MAX_LENGTH
          "
          placeholder="간단한 방문 의견을 남겨보세요. 입력하지 않아도 됩니다."
          :disabled="isSubmitting"
        />
      </div>

      <p
        v-if="errorMessage"
        class="place-rating-form__error"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <p
        v-if="successMessage"
        class="place-rating-form__success"
        role="status"
      >
        {{ successMessage }}
      </p>

      <button
        type="submit"
        class="button button--primary"
        :disabled="
          isSubmitting ||
          !selectedRating
        "
      >
        {{
          isSubmitting
            ? '저장 중'
            : '별점 기록'
        }}
      </button>
    </form>

    <div
      v-if="recentRatings.length"
      class="recent-rating-list"
    >
      <h3>최근 기록</h3>

      <article
        v-for="ratingRecord in recentRatings"
        :key="ratingRecord.id"
        class="recent-rating-item"
      >
        <div class="recent-rating-item__header">
          <strong>
            {{
              '★'.repeat(
                ratingRecord.rating,
              )
            }}

            {{
              '☆'.repeat(
                5 - ratingRecord.rating,
              )
            }}
          </strong>

          <span>
            {{
              formatDateTime(
                ratingRecord.createdAt,
              )
            }}
          </span>
        </div>

        <p v-if="ratingRecord.comment">
          {{ ratingRecord.comment }}
        </p>

        <p v-else>
          의견 없이 별점만 기록했습니다.
        </p>
      </article>
    </div>
  </section>
</template>