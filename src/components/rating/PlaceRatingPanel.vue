<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import StarRatingInput from './StarRatingInput.vue'

import {
  RATING_CHANGED_EVENT,
  RATING_COMMENT_MAX_LENGTH,
  RATING_MAX_VALUE,
  RATING_STORAGE_KEY,
} from '../../constants/ratings'

import {
  addPlaceRating,
  getPlaceRatings,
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

  placeTitle: {
    type: String,
    default: '',
  },
})

const selectedRating = ref(0)
const comment = ref('')

const ratings = ref([])

const summary = ref({
  average: null,
  count: 0,
})

const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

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

const commentLength = computed(() => {
  return comment.value.length
})

const recentRatings = computed(() => {
  return ratings.value.slice(0, 5)
})

const selectedRatingText = computed(() => {
  if (!selectedRating.value) {
    return '아직 별점을 선택하지 않았습니다.'
  }

  return `${selectedRating.value}점을 선택했습니다.`
})

const refreshRatings = () => {
  if (!normalizedPoiId.value) {
    ratings.value = []

    summary.value = {
      average: null,
      count: 0,
    }

    return
  }

  try {
    ratings.value =
      getPlaceRatings(
        normalizedPoiId.value,
      )

    summary.value =
      getPlaceRatingSummary(
        normalizedPoiId.value,
      )
  } catch (error) {
    console.error(
      '장소 별점 기록을 불러오지 못했습니다.',
      error,
    )

    ratings.value = []

    summary.value = {
      average: null,
      count: 0,
    }
  }
}

const resetForm = () => {
  selectedRating.value = 0
  comment.value = ''
}

const clearMessages = () => {
  errorMessage.value = ''
  successMessage.value = ''
}

const handleSubmit = () => {
  if (
    isSubmitting.value ||
    !normalizedPoiId.value
  ) {
    return
  }

  clearMessages()

  if (
    !Number.isInteger(
      selectedRating.value,
    ) ||
    selectedRating.value < 1 ||
    selectedRating.value >
      RATING_MAX_VALUE
  ) {
    errorMessage.value =
      '1점부터 5점 사이의 별점을 선택해 주세요.'

    return
  }

  isSubmitting.value = true

  try {
    addPlaceRating({
      poiId:
        normalizedPoiId.value,

      rating:
        selectedRating.value,

      comment:
        comment.value,
    })

    refreshRatings()
    resetForm()

    successMessage.value =
      '이 브라우저에 별점이 저장되었습니다.'
  } catch (error) {
    console.error(
      '장소 별점을 저장하지 못했습니다.',
      error,
    )

    errorMessage.value =
      error instanceof Error
        ? error.message
        : '장소 별점을 저장하지 못했습니다.'
  } finally {
    isSubmitting.value = false
  }
}

const formatRatingDate = (value) => {
  const date = new Date(value)

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return '날짜 정보 없음'
  }

  return new Intl.DateTimeFormat(
    'ko-KR',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  ).format(date)
}

const handleStorageChange = (event) => {
  if (
    event.key &&
    event.key !== RATING_STORAGE_KEY
  ) {
    return
  }

  refreshRatings()
}

watch(
  normalizedPoiId,
  () => {
    clearMessages()
    resetForm()
    refreshRatings()
  },
  {
    immediate: true,
  },
)

onMounted(() => {
  window.addEventListener(
    RATING_CHANGED_EVENT,
    refreshRatings,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    RATING_CHANGED_EVENT,
    refreshRatings,
  )

  window.removeEventListener(
    'storage',
    handleStorageChange,
  )
})
</script>

<template>
  <section class="place-rating-panel">
    <header class="place-rating-panel__header">
      <div>
        <p>LOCAL RATING</p>

        <h2>이 장소 평가하기</h2>

        <span>
          {{
            placeTitle
              ? `${placeTitle}에 대한 평가를 남겨보세요.`
              : '이 장소에 대한 평가를 남겨보세요.'
          }}
        </span>
      </div>

      <span class="place-rating-panel__storage-badge">
        LOCAL
      </span>
    </header>

    <section class="place-rating-panel__summary">
      <div class="place-rating-panel__score">
        <span>평균 별점</span>

        <strong>
          {{ averageText }}
        </strong>

        <small>
          5점 만점
        </small>
      </div>

      <div class="place-rating-panel__summary-detail">
        <div
          class="place-rating-panel__summary-stars"
          aria-hidden="true"
        >
          <svg
            v-for="index in RATING_MAX_VALUE"
            :key="index"
            viewBox="0 0 24 24"
            :class="{
              'place-rating-panel__summary-star--filled':
                index <=
                filledStarCount,
            }"
          >
            <path
              d="m12 2.8 2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92L12 2.8Z"
            />
          </svg>
        </div>

        <strong>
          {{
            summary.count
              ? `${summary.count}개의 브라우저 평가`
              : '아직 등록된 평가가 없습니다.'
          }}
        </strong>

        <p>
          이 결과는 현재 브라우저에 저장된
          기록만 집계합니다.
        </p>
      </div>
    </section>

    <form
      class="place-rating-panel__form"
      @submit.prevent="handleSubmit"
    >
      <fieldset>
        <legend>
          <span>01</span>

          <span>별점 선택</span>
        </legend>

        <StarRatingInput
          v-model="selectedRating"
          :disabled="isSubmitting"
          :label="
            `${placeTitle || '현재 장소'} 별점 선택`
          "
          @change="clearMessages"
        />

        <p class="place-rating-panel__selected">
          {{ selectedRatingText }}
        </p>
      </fieldset>

      <div class="place-rating-panel__comment">
        <div class="place-rating-panel__field-heading">
          <label for="place-rating-comment">
            <span>02</span>

            <span>짧은 의견</span>
          </label>

          <small
            :class="{
              'place-rating-panel__counter--limit':
                commentLength >=
                RATING_COMMENT_MAX_LENGTH,
            }"
          >
            {{ commentLength }} /
            {{ RATING_COMMENT_MAX_LENGTH }}
          </small>
        </div>

        <textarea
          id="place-rating-comment"
          v-model="comment"
          :maxlength="
            RATING_COMMENT_MAX_LENGTH
          "
          rows="4"
          placeholder="선택 사항입니다. 이 장소에서 느낀 점을 짧게 남겨보세요."
          :disabled="isSubmitting"
          @input="clearMessages"
        ></textarea>
      </div>

      <div
        v-if="errorMessage"
        class="place-rating-panel__message place-rating-panel__message--error"
        role="alert"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="successMessage"
        class="place-rating-panel__message place-rating-panel__message--success"
        role="status"
      >
        {{ successMessage }}
      </div>

      <button
        type="submit"
        class="place-rating-panel__submit"
        :disabled="
          isSubmitting ||
          !normalizedPoiId
        "
      >
        <span>
          {{
            isSubmitting
              ? '별점 저장 중'
              : '이 브라우저에 별점 저장'
          }}
        </span>

        <span aria-hidden="true">
          →
        </span>
      </button>

      <p class="place-rating-panel__notice">
        별점과 의견은 서버에 전송되지 않고
        현재 브라우저의 localStorage에만
        저장됩니다.
      </p>
    </form>

    <section class="place-rating-panel__history">
      <header>
        <div>
          <p>RECENT RATINGS</p>

          <h3>최근 평가 기록</h3>
        </div>

        <span>
          최대 5개 표시
        </span>
      </header>

      <div
        v-if="recentRatings.length"
        class="place-rating-panel__history-list"
      >
        <article
          v-for="ratingRecord in recentRatings"
          :key="ratingRecord.id"
          class="place-rating-panel__history-item"
        >
          <div class="place-rating-panel__history-score">
            <strong>
              {{ ratingRecord.rating }}
            </strong>

            <span>/ 5</span>
          </div>

          <div class="place-rating-panel__history-content">
            <div
              class="place-rating-panel__history-stars"
              aria-hidden="true"
            >
              <span
                v-for="index in RATING_MAX_VALUE"
                :key="index"
                :class="{
                  'place-rating-panel__history-star--filled':
                    index <=
                    ratingRecord.rating,
                }"
              >
                ★
              </span>
            </div>

            <p>
              {{
                ratingRecord.comment ||
                '작성된 의견이 없습니다.'
              }}
            </p>

            <small>
              {{
                formatRatingDate(
                  ratingRecord.createdAt,
                )
              }}
            </small>
          </div>
        </article>
      </div>

      <div
        v-else
        class="place-rating-panel__empty"
      >
        <span aria-hidden="true">
          ☆
        </span>

        <strong>
          첫 번째 평가를 남겨보세요.
        </strong>

        <p>
          등록한 별점은 장소 카드와 추천
          결과에도 반영됩니다.
        </p>
      </div>
    </section>
  </section>
</template>