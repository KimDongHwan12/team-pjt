<script setup>
import {
  computed,
  onMounted,
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'

import RecommendationPlaceCard from '../components/recommend/RecommendationPlaceCard.vue'

import {
  SEOUL_DATA_FILES,
  SEOUL_TOTAL_PLACE_COUNT,
} from '../constants/dataFiles'

import {
  createRecommendation,
} from '../services/recommendationService'

const route = useRoute()
const router = useRouter()

const VALID_DURATIONS = new Set([
  30,
  60,
  90,
])

const VALID_CATEGORY_KEYS = new Set(
  SEOUL_DATA_FILES.map((source) => {
    return source.key
  }),
)

const DURATION_OPTIONS = Object.freeze([
  {
    value: 30,
    label: '30분',
    title: '한 곳에 집중',
    description:
      '가볍게 방문할 서울 장소 1곳',
    placeCount: 1,
  },

  {
    value: 60,
    label: '60분',
    title: '두 곳을 연결',
    description:
      '서로 가까운 서울 장소 2곳',
    placeCount: 2,
  },

  {
    value: 90,
    label: '90분',
    title: '짧은 코스 완성',
    description:
      '순서대로 살펴볼 서울 장소 3곳',
    placeCount: 3,
  },
])

const normalizeDuration = (value) => {
  const duration = Number(value)

  return VALID_DURATIONS.has(duration)
    ? duration
    : 30
}

const normalizeCategory = (value) => {
  const categoryKey = String(
    value ?? '',
  ).trim()

  return VALID_CATEGORY_KEYS.has(
    categoryKey,
  )
    ? categoryKey
    : 'all'
}

const selectedDuration = ref(
  normalizeDuration(
    route.query.duration,
  ),
)

const selectedCategory = ref(
  normalizeCategory(
    route.query.category,
  ),
)

const origin = ref(null)
const locationStatus = ref('idle')
const locationErrorMessage = ref('')

const recommendation = ref(null)
const recommendationError = ref('')

const isGenerating = ref(false)
const variant = ref(0)

let latestRecommendationRequestId = 0

const categoryOptions = computed(() => {
  return [
    {
      key: 'all',
      label: '전체 분야',
      shortLabel: '전체',
      total: SEOUL_TOTAL_PLACE_COUNT,
    },

    ...SEOUL_DATA_FILES.map((source) => {
      return {
        key: source.key,
        label: source.label,
        shortLabel:
          source.shortLabel ||
          source.label,
        total: source.total,
      }
    }),
  ]
})

const selectedDurationOption = computed(() => {
  return (
    DURATION_OPTIONS.find((option) => {
      return (
        option.value ===
        selectedDuration.value
      )
    }) ?? DURATION_OPTIONS[0]
  )
})

const selectedCategoryOption = computed(() => {
  return (
    categoryOptions.value.find(
      (option) => {
        return (
          option.key ===
          selectedCategory.value
        )
      },
    ) ?? categoryOptions.value[0]
  )
})

const locationStatusLabel = computed(() => {
  if (locationStatus.value === 'requesting') {
    return '현재 위치를 확인하는 중입니다.'
  }

  if (locationStatus.value === 'success') {
    return '현재 위치가 추천 조건에 적용되었습니다.'
  }

  if (locationStatus.value === 'error') {
    return (
      locationErrorMessage.value ||
      '현재 위치를 확인하지 못했습니다.'
    )
  }

  if (
    locationStatus.value ===
    'unsupported'
  ) {
    return '이 브라우저는 위치 기능을 지원하지 않습니다.'
  }

  return '위치를 사용하지 않아도 추천받을 수 있습니다.'
})

const locationStatusClass = computed(() => {
  return {
    'recommend-location-status--requesting':
      locationStatus.value ===
      'requesting',

    'recommend-location-status--success':
      locationStatus.value ===
      'success',

    'recommend-location-status--error':
      [
        'error',
        'unsupported',
      ].includes(locationStatus.value),
  }
})

const recommendationTitle = computed(() => {
  if (!recommendation.value) {
    return '추천 조건을 선택해 주세요.'
  }

  return [
    `${recommendation.value.duration}분`,
    recommendation.value.categoryLabel,
    '추천 코스',
  ].join(' · ')
})

const routeDistanceText = computed(() => {
  if (!recommendation.value) {
    return '-'
  }

  if (
    recommendation.value.placeCount <= 1
  ) {
    return '단일 장소'
  }

  const distance = Number(
    recommendation.value
      .totalRouteDistanceKm,
  )

  if (!Number.isFinite(distance)) {
    return '정보 없음'
  }

  if (distance < 1) {
    return `${Math.round(
      distance * 1000,
    ).toLocaleString('ko-KR')}m`
  }

  return `${distance.toFixed(1)}km`
})

const recommendationWarnings = computed(() => {
  if (
    !Array.isArray(
      recommendation.value?.warnings,
    )
  ) {
    return []
  }

  return recommendation.value.warnings
})

const hasRecommendation = computed(() => {
  return Boolean(
    recommendation.value?.places?.length,
  )
})

const syncRouteState = async () => {
  const nextQuery = {
    duration: String(
      selectedDuration.value,
    ),
  }

  if (
    selectedCategory.value !== 'all'
  ) {
    nextQuery.category =
      selectedCategory.value
  }

  const currentDuration = String(
    route.query.duration ?? '',
  )

  const currentCategory = String(
    route.query.category ?? '',
  )

  const nextCategory = String(
    nextQuery.category ?? '',
  )

  if (
    currentDuration ===
      nextQuery.duration &&
    currentCategory === nextCategory
  ) {
    return
  }

  await router.replace({
    name: 'recommend',
    query: nextQuery,
  })
}

const generateRecommendation = async ({
  syncRoute = true,
} = {}) => {
  if (isGenerating.value) {
    return
  }

  isGenerating.value = true
  recommendationError.value = ''

  try {
    const result =
      await createRecommendation({
        duration:
          selectedDuration.value,

        categoryKey:
          selectedCategory.value,

        origin: origin.value,

        variant: variant.value,
      })

    recommendation.value = result

    if (syncRoute) {
      await syncRouteState()
    }
  } catch (error) {
    console.error(
      '추천 코스를 생성하지 못했습니다.',
      error,
    )

    recommendation.value = null

    recommendationError.value =
      error instanceof Error
        ? error.message
        : '추천 코스를 생성하지 못했습니다.'
  } finally {
    isGenerating.value = false
  }
}

const selectDuration = async (
  duration,
) => {
  if (
    isGenerating.value ||
    selectedDuration.value === duration
  ) {
    return
  }

  selectedDuration.value = duration
  variant.value = 0

  await generateRecommendation()
}

const selectCategory = async (
  categoryKey,
) => {
  if (
    isGenerating.value ||
    selectedCategory.value ===
      categoryKey
  ) {
    return
  }

  selectedCategory.value = categoryKey
  variant.value = 0

  await generateRecommendation()
}

const createAnotherCourse = async () => {
  variant.value += 1

  await generateRecommendation()
}

const retryRecommendation = async () => {
  await generateRecommendation()
}

const getGeolocationErrorMessage = (
  error,
) => {
  if (!error) {
    return '현재 위치를 확인하지 못했습니다.'
  }

  if (error.code === 1) {
    return '위치 권한이 거부되었습니다. 브라우저 설정에서 위치 권한을 허용할 수 있습니다.'
  }

  if (error.code === 2) {
    return '현재 위치 정보를 사용할 수 없습니다.'
  }

  if (error.code === 3) {
    return '현재 위치 확인 시간이 초과되었습니다.'
  }

  return '현재 위치를 확인하지 못했습니다.'
}

const requestCurrentLocation = () => {
  if (
    typeof navigator === 'undefined' ||
    !navigator.geolocation
  ) {
    locationStatus.value =
      'unsupported'

    locationErrorMessage.value =
      '이 브라우저는 위치 기능을 지원하지 않습니다.'

    return
  }

  if (
    locationStatus.value ===
      'requesting' ||
    isGenerating.value
  ) {
    return
  }

  locationStatus.value = 'requesting'
  locationErrorMessage.value = ''

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const latitude = Number(
        position.coords.latitude,
      )

      const longitude = Number(
        position.coords.longitude,
      )

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        locationStatus.value = 'error'

        locationErrorMessage.value =
          '유효한 위치 좌표를 확인하지 못했습니다.'

        return
      }

      origin.value = {
        latitude,
        longitude,
        label: '현재 위치',
      }

      locationStatus.value = 'success'
      variant.value = 0

      await generateRecommendation()
    },

    (error) => {
      origin.value = null
      locationStatus.value = 'error'

      locationErrorMessage.value =
        getGeolocationErrorMessage(error)
    },

    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    },
  )
}

const clearCurrentLocation = async () => {
  origin.value = null
  locationStatus.value = 'idle'
  locationErrorMessage.value = ''
  variant.value = 0

  await generateRecommendation()
}

watch(
  [
    () => route.query.duration,
    () => route.query.category,
  ],

  async () => {
    const nextDuration =
      normalizeDuration(
        route.query.duration,
      )

    const nextCategory =
      normalizeCategory(
        route.query.category,
      )

    const hasChanged =
      nextDuration !==
        selectedDuration.value ||
      nextCategory !==
        selectedCategory.value

    if (!hasChanged) {
      return
    }

    selectedDuration.value =
      nextDuration

    selectedCategory.value =
      nextCategory

    variant.value = 0

    await generateRecommendation({
      syncRoute: false,
    })
  },
)

onMounted(() => {
  generateRecommendation()
})
</script>

<template>
  <DefaultLayout>
    <section class="recommend-dashboard-page">
      <div class="page-container">
        <header class="recommend-dashboard-hero">
          <div class="recommend-dashboard-hero__copy">
            <p class="recommend-dashboard-hero__eyebrow">
              TIME FIT COURSE
            </p>

            <h1>
              여유 시간에 맞는
              <strong>서울 코스 추천</strong>
            </h1>

            <p>
              지금 사용할 수 있는 시간과 관심
              분야를 선택하면 서울 장소를
              규칙 기반으로 연결합니다.
            </p>
          </div>

          <div
            class="recommend-dashboard-hero__times"
            aria-label="추천 시간 종류"
          >
            <article>
              <strong>30</strong>
              <span>MIN</span>
              <small>장소 1곳</small>
            </article>

            <article>
              <strong>60</strong>
              <span>MIN</span>
              <small>장소 2곳</small>
            </article>

            <article>
              <strong>90</strong>
              <span>MIN</span>
              <small>장소 3곳</small>
            </article>
          </div>
        </header>

        <div class="recommend-workspace">
          <aside class="recommend-settings-column">
            <form
              class="recommend-settings-panel"
              @submit.prevent="
                generateRecommendation()
              "
            >
              <header class="recommend-settings-header">
                <div>
                  <p>COURSE SETTINGS</p>

                  <h2>추천 조건 설정</h2>
                </div>

                <span>
                  3단계
                </span>
              </header>

              <section class="recommend-setting-section">
                <header class="recommend-setting-section__header">
                  <span>01</span>

                  <div>
                    <h3>여유 시간</h3>

                    <p>
                      지금 사용할 수 있는 시간을
                      선택하세요.
                    </p>
                  </div>
                </header>

                <div
                  class="recommend-duration-options"
                  role="radiogroup"
                  aria-label="여유 시간 선택"
                >
                  <button
                    v-for="option in DURATION_OPTIONS"
                    :key="option.value"
                    type="button"
                    role="radio"
                    class="recommend-duration-option"
                    :class="{
                      'recommend-duration-option--active':
                        selectedDuration ===
                        option.value,
                    }"
                    :aria-checked="
                      selectedDuration ===
                      option.value
                    "
                    :disabled="isGenerating"
                    @click="
                      selectDuration(
                        option.value,
                      )
                    "
                  >
                    <strong>
                      {{ option.label }}
                    </strong>

                    <span>
                      {{ option.title }}
                    </span>

                    <small>
                      {{ option.description }}
                    </small>
                  </button>
                </div>
              </section>

              <section class="recommend-setting-section">
                <header class="recommend-setting-section__header">
                  <span>02</span>

                  <div>
                    <h3>관심 분야</h3>

                    <p>
                      추천받고 싶은 서울 장소
                      분야를 선택하세요.
                    </p>
                  </div>
                </header>

                <div
                  class="recommend-category-options"
                  role="radiogroup"
                  aria-label="관심 분야 선택"
                >
                  <button
                    v-for="category in categoryOptions"
                    :key="category.key"
                    type="button"
                    role="radio"
                    class="recommend-category-option"
                    :class="{
                      'recommend-category-option--active':
                        selectedCategory ===
                        category.key,
                    }"
                    :aria-checked="
                      selectedCategory ===
                      category.key
                    "
                    :disabled="isGenerating"
                    @click="
                      selectCategory(
                        category.key,
                      )
                    "
                  >
                    <span>
                      {{ category.shortLabel }}
                    </span>

                    <small>
                      {{
                        category.total.toLocaleString(
                          'ko-KR',
                        )
                      }}
                    </small>
                  </button>
                </div>
              </section>

              <section class="recommend-setting-section">
                <header class="recommend-setting-section__header">
                  <span>03</span>

                  <div>
                    <h3>위치 기준</h3>

                    <p>
                      선택 사항이며, 사용 시 첫
                      장소의 거리 점수에
                      반영됩니다.
                    </p>
                  </div>
                </header>

                <div
  class="recommend-location-card"
  :class="locationStatusClass"
  role="status"
  aria-live="polite"
  :aria-busy="
    locationStatus === 'requesting'
  "
>
                  <div class="recommend-location-card__icon">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="3"
                      />

                      <circle
                        cx="12"
                        cy="12"
                        r="8"
                      />

                      <path d="M12 2v3" />
                      <path d="M12 19v3" />
                      <path d="M2 12h3" />
                      <path d="M19 12h3" />
                    </svg>
                  </div>

                  <div class="recommend-location-card__content">
                    <strong>
                      {{
                        origin
                          ? '현재 위치 사용 중'
                          : '현재 위치 미사용'
                      }}
                    </strong>

                    <p>
                      {{ locationStatusLabel }}
                    </p>

                    <small v-if="origin">
                      위치 좌표는 추천 계산에만
                      사용하며 별도로 저장하지
                      않습니다.
                    </small>
                  </div>

                  <div class="recommend-location-card__actions">
                    <button
                      v-if="!origin"
                      type="button"
                      :disabled="
                        locationStatus ===
                          'requesting' ||
                        isGenerating
                      "
                      @click="
                        requestCurrentLocation
                      "
                    >
                      {{
                        locationStatus ===
                        'requesting'
                          ? '확인 중'
                          : '위치 사용'
                      }}
                    </button>

                    <button
                      v-else
                      type="button"
                      class="recommend-location-card__remove"
                      :disabled="isGenerating"
                      @click="
                        clearCurrentLocation
                      "
                    >
                      위치 해제
                    </button>
                  </div>
                </div>
              </section>

              <div class="recommend-selected-condition">
                <span>선택한 조건</span>

                <strong>
                  {{ selectedDuration }}분 ·
                  {{
                    selectedCategoryOption.label
                  }}
                </strong>

                <small>
                  {{
                    selectedDurationOption.placeCount
                  }}개 장소 중심
                </small>
              </div>

              <button
                type="submit"
                class="recommend-generate-button"
                :disabled="isGenerating"
              >
                <span>
                  {{
                    isGenerating
                      ? '추천 코스 생성 중'
                      : '이 조건으로 추천받기'
                  }}
                </span>

                <span aria-hidden="true">
                  →
                </span>
              </button>

              <a
  href="#recommend-results"
  class="recommend-mobile-result-link"
>
  <span>
    추천 결과 영역으로 이동
  </span>

  <span aria-hidden="true">
    ↓
  </span>
</a>

              <p class="recommend-settings-notice">
                추천 결과는 실제 도보 경로나
                운영시간이 아니라 장소 좌표,
                선택 분야, 데이터 완성도와
                브라우저 별점을 반영한 앱 내부
                규칙입니다.
              </p>
            </form>
          </aside>

          <main
  id="recommend-results"
  class="recommend-results-column"
  aria-live="polite"
  :aria-busy="isGenerating"
>
            <section class="recommend-results-panel">
              <header class="recommend-results-header">
                <div>
                  <p>RECOMMENDATION RESULT</p>

                  <h2>
                    {{ recommendationTitle }}
                  </h2>

                  <span v-if="recommendation">
                    {{
                      recommendation.locationLabel
                    }}
                    기준 ·
                    {{
                      recommendation.placeCount
                    }}개 장소
                  </span>
                </div>

                <button
                  v-if="
                    hasRecommendation &&
                    !isGenerating
                  "
                  type="button"
                  class="recommend-another-button"
                  @click="createAnotherCourse"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M20 11a8 8 0 1 0-2.34 5.66"
                    />

                    <path d="M20 4v7h-7" />
                  </svg>

                  다른 코스
                </button>
              </header>

              <div
                v-if="isGenerating"
                class="recommend-loading-state"
                role="status"
              >
                <div class="recommend-loading-state__spinner"></div>

                <strong>
                  서울 장소를 조합하고 있습니다.
                </strong>

                <p>
                  선택한 시간과 관심 분야에
                  맞는 장소를 확인합니다.
                </p>

                <div class="recommend-loading-cards">
                  <span
                    v-for="index in
                      selectedDurationOption.placeCount"
                    :key="index"
                  ></span>
                </div>
              </div>

              <section
                v-else-if="recommendationError"
                class="recommend-error-state"
              >
                <div class="recommend-error-state__icon">
                  !
                </div>

                <h3>
                  추천 코스를 만들지 못했습니다.
                </h3>

                <p>
                  {{ recommendationError }}
                </p>

                <button
                  type="button"
                  class="dashboard-primary-link"
                  @click="retryRecommendation"
                >
                  다시 추천받기
                </button>
              </section>

              <template
                v-else-if="hasRecommendation"
              >
                <section class="recommend-summary-grid">
                  <article>
                    <span>선택 시간</span>

                    <strong>
                      {{
                        recommendation.duration
                      }}분
                    </strong>

                    <small>
                      설정한 전체 여유시간
                    </small>
                  </article>

                  <article>
                    <span>추천 장소</span>

                    <strong>
                      {{
                        recommendation.placeCount
                      }}곳
                    </strong>

                    <small>
                      순서대로 방문할 장소
                    </small>
                  </article>

                  <article>
                    <span>추천 체류</span>

                    <strong>
                      {{
                        recommendation.totalStayMinutes
                      }}분
                    </strong>

                    <small>
                      장소 체류시간 합계
                    </small>
                  </article>

                  <article>
                    <span>전환 여유</span>

                    <strong>
                      {{
                        recommendation.bufferMinutes
                      }}분
                    </strong>

                    <small>
                      이동·준비용 참고 여유
                    </small>
                  </article>

                  <article>
                    <span>장소 간 거리</span>

                    <strong>
                      {{ routeDistanceText }}
                    </strong>

                    <small>
                      직선거리 기준
                    </small>
                  </article>
                </section>

                <div
                  v-if="
                    recommendationWarnings.length
                  "
                  class="recommend-data-warning"
                  role="status"
                >
                  <strong>
                    일부 서울 데이터 파일을
                    불러오지 못했습니다.
                  </strong>

                  <span>
                    정상적으로 읽은 장소만
                    추천 결과에 사용했습니다.
                  </span>
                </div>

                <section class="recommend-route-section">
                  <header class="recommend-route-header">
                    <div>
                      <p>COURSE ORDER</p>

                      <h3>추천 이동 순서</h3>
                    </div>

                    <span>
                      실제 이동시간이 아닌
                      직선거리 기반 순서
                    </span>
                  </header>

                  <div class="recommend-route-origin">
                    <div class="recommend-route-origin__marker">
                      <span></span>
                    </div>

                    <div>
                      <strong>
                        {{
                          recommendation.usesCurrentLocation
                            ? '현재 위치에서 시작'
                            : '위치 기준 없이 시작'
                        }}
                      </strong>

                      <p>
                        {{
                          recommendation.usesCurrentLocation
                            ? '첫 장소 선정에 현재 위치와의 거리를 반영했습니다.'
                            : '장소 데이터 완성도와 선택 분야를 중심으로 선정했습니다.'
                        }}
                      </p>
                    </div>
                  </div>

                  <div class="recommend-route-list">
                    <RecommendationPlaceCard
                      v-for="(
                        recommendedPlace,
                        index
                      ) in recommendation.places"
                      :key="`${recommendedPlace.typeKey}-${recommendedPlace.id}`"
                      :place="recommendedPlace"
                      :is-last="
                        index ===
                        recommendation.places.length -
                          1
                      "
                    />
                  </div>
                </section>

                <footer class="recommend-results-footer">
                  <div>
                    <strong>
                      결과가 마음에 들지 않나요?
                    </strong>

                    <p>
                      같은 조건에서 다른 장소
                      조합을 다시 확인할 수
                      있습니다.
                    </p>
                  </div>

                  <button
                    type="button"
                    class="dashboard-primary-link"
                    @click="createAnotherCourse"
                  >
                    다른 코스 추천

                    <span aria-hidden="true">
                      →
                    </span>
                  </button>
                </footer>
              </template>

              <section
                v-else
                class="recommend-empty-state"
              >
                <div class="recommend-empty-state__visual">
                  <span>30</span>
                  <span>60</span>
                  <span>90</span>
                </div>

                <h3>
                  추천 조건을 선택해 주세요.
                </h3>

                <p>
                  여유 시간과 관심 분야를
                  선택하면 서울 장소를 연결한
                  코스가 이곳에 표시됩니다.
                </p>
              </section>
            </section>
          </main>
        </div>

        <section class="recommend-policy-panel">
          <article>
            <span>01</span>

            <div>
              <strong>
                직선거리 기반
              </strong>

              <p>
                실제 도보·대중교통 경로가 아닌
                위도와 경도의 직선거리입니다.
              </p>
            </div>
          </article>

          <article>
            <span>02</span>

            <div>
              <strong>
                예상 체류시간
              </strong>

              <p>
                추천 규칙이 배정한 참고값으로
                실제 관람시간과 다를 수 있습니다.
              </p>
            </div>
          </article>

          <article>
            <span>03</span>

            <div>
              <strong>
                운영정보 미포함
              </strong>

              <p>
                운영시간, 가격과 휴무일은 제공
                JSON에 없으면 표시하지 않습니다.
              </p>
            </div>
          </article>
        </section>
      </div>
    </section>
  </DefaultLayout>
</template>