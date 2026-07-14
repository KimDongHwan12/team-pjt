<script setup>
import {
  computed,
  ref,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'

import RecommendationPlaceCard from '../components/recommend/RecommendationPlaceCard.vue'


import {
  SEOUL_DATA_FILES,
} from '../constants/dataFiles'

import {
  createRecommendation,
} from '../services/recommendationService'

import {
  formatDistance,
} from '../utils/distance'

const AVAILABLE_DURATIONS = [30, 60, 90]

const route = useRoute()
const router = useRouter()

const getInitialDuration = () => {
  const duration = Number(route.query.duration)

  return AVAILABLE_DURATIONS.includes(duration)
    ? duration
    : 30
}

const selectedDuration = ref(
  getInitialDuration(),
)

const selectedCategory = ref('all')

const currentLocation = ref(null)
const locationStatus = ref('idle')
const locationMessage = ref('')

const recommendation = ref(null)
const isLoading = ref(false)
const errorMessage = ref('')

const recommendationVariant = ref(0)

const categoryOptions = computed(() => {
  return [
    {
      key: 'all',
      label: '전체',
    },

    ...SEOUL_DATA_FILES.map((source) => ({
      key: source.key,
      label: source.shortLabel,
    })),
  ]
})

const hasCurrentLocation = computed(() => {
  return Boolean(currentLocation.value)
})

const selectDuration = async (duration) => {
  selectedDuration.value = duration
  recommendation.value = null
  errorMessage.value = ''

  await router.replace({
    name: 'recommend',

    query: {
      ...route.query,
      duration: String(duration),
    },
  })
}

const requestCurrentLocation = () => {
  locationMessage.value = ''

  if (!navigator.geolocation) {
    locationStatus.value = 'error'
    locationMessage.value =
      '이 브라우저에서는 현재 위치 기능을 사용할 수 없습니다.'

    return
  }

  locationStatus.value = 'loading'

  navigator.geolocation.getCurrentPosition(
    (position) => {
      currentLocation.value = {
        latitude:
          position.coords.latitude,

        longitude:
          position.coords.longitude,

        accuracy:
          position.coords.accuracy,

        label: '현재 위치',
      }

      locationStatus.value = 'success'

      locationMessage.value =
        '현재 위치를 추천 기준으로 사용합니다.'

      recommendation.value = null
    },

    (error) => {
      currentLocation.value = null
      locationStatus.value = 'error'

      if (error.code === error.PERMISSION_DENIED) {
        locationMessage.value =
          '위치 권한이 거부되었습니다. 위치 없이도 추천받을 수 있습니다.'

        return
      }

      if (
        error.code === error.POSITION_UNAVAILABLE
      ) {
        locationMessage.value =
          '현재 위치 정보를 확인할 수 없습니다.'

        return
      }

      if (error.code === error.TIMEOUT) {
        locationMessage.value =
          '현재 위치 요청 시간이 초과되었습니다.'

        return
      }

      locationMessage.value =
        '현재 위치를 가져오는 중 문제가 발생했습니다.'
    },

    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    },
  )
}

const clearCurrentLocation = () => {
  currentLocation.value = null
  locationStatus.value = 'idle'
  locationMessage.value =
    '현재 위치 사용을 해제했습니다.'
  recommendation.value = null
}

const generateRecommendation = async ({
  useNewVariant = false,
} = {}) => {
  if (useNewVariant) {
    recommendationVariant.value += 1
  }

  isLoading.value = true
  errorMessage.value = ''

  try {
    recommendation.value =
      await createRecommendation({
        duration: selectedDuration.value,

        categoryKey:
          selectedCategory.value,

        origin: currentLocation.value,

        variant:
          recommendationVariant.value,
      })
  } catch (error) {
    recommendation.value = null

    errorMessage.value =
      error instanceof Error
        ? error.message
        : '추천 코스를 생성하지 못했습니다.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <DefaultLayout>
    <section class="recommend-page">
      <div class="page-container">
        <header class="recommend-page__header">
          <p class="eyebrow">
            30 · 60 · 90
          </p>

          <h1>
            지금의 여유에 맞는<br />
            서울 코스를 찾아보세요.
          </h1>

          <p>
            <code>public/data/seoul</code>에 있는
            서울 전체 JSON 데이터를 바탕으로
            시간과 관심 분야에 맞는 장소를 추천합니다.
          </p>
        </header>

        <section class="recommend-setting-panel">
          <div class="recommend-setting-group">
            <div class="recommend-setting-heading">
              <span>STEP 01</span>
              <h2>사용 가능한 시간</h2>
            </div>

            <div
              class="duration-selector"
              aria-label="사용 가능한 시간 선택"
            >
              <button
                v-for="duration in AVAILABLE_DURATIONS"
                :key="duration"
                type="button"
                class="duration-option"
                :class="{
                  'duration-option--active':
                    selectedDuration === duration,
                }"
                :aria-pressed="
                  selectedDuration === duration
                "
                @click="selectDuration(duration)"
              >
                <strong>{{ duration }}</strong>
                <span>분</span>
              </button>
            </div>
          </div>

          <div class="recommend-setting-group">
            <div class="recommend-setting-heading">
              <span>STEP 02</span>
              <h2>관심 분야</h2>
            </div>

            <div
              class="interest-selector"
              aria-label="관심 분야 선택"
            >
              <button
                v-for="category in categoryOptions"
                :key="category.key"
                type="button"
                class="interest-option"
                :class="{
                  'interest-option--active':
                    selectedCategory === category.key,
                }"
                :aria-pressed="
                  selectedCategory === category.key
                "
                @click="
                  selectedCategory = category.key;
                  recommendation = null;
                "
              >
                {{ category.label }}
              </button>
            </div>
          </div>

          <div class="recommend-setting-group">
            <div class="recommend-setting-heading">
              <span>STEP 03</span>
              <h2>현재 위치</h2>
            </div>

            <div class="location-setting">
              <div>
                <strong v-if="hasCurrentLocation">
                  현재 위치 사용 중
                </strong>

                <strong v-else>
                  현재 위치를 사용하지 않음
                </strong>

                <p>
                  위치를 허용하면 가까운 장소에
                  더 높은 추천 점수를 부여합니다.
                </p>

                <p
                  v-if="locationMessage"
                  class="location-setting__message"
                  :class="{
                    'location-setting__message--error':
                      locationStatus === 'error',
                  }"
                  role="status"
                >
                  {{ locationMessage }}
                </p>
              </div>

              <div class="location-setting__actions">
                <button
                  v-if="!hasCurrentLocation"
                  type="button"
                  class="button button--secondary"
                  :disabled="
                    locationStatus === 'loading'
                  "
                  @click="requestCurrentLocation"
                >
                  {{
                    locationStatus === 'loading'
                      ? '위치 확인 중'
                      : '현재 위치 사용'
                  }}
                </button>

                <button
                  v-else
                  type="button"
                  class="button button--secondary"
                  @click="clearCurrentLocation"
                >
                  위치 사용 해제
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="recommend-submit-button"
            :disabled="isLoading"
            @click="generateRecommendation()"
          >
            <span>
              {{
                isLoading
                  ? '추천 코스를 만드는 중'
                  : `${selectedDuration}분 코스 추천받기`
              }}
            </span>

            <span aria-hidden="true">→</span>
          </button>
        </section>

        <div
          v-if="errorMessage"
          class="recommend-error"
          role="alert"
        >
          <h2>추천을 완료하지 못했습니다.</h2>
          <p>{{ errorMessage }}</p>
        </div>

        <section
          v-if="recommendation"
          class="recommend-result"
          aria-live="polite"
        >
          <header class="recommend-result__header">
            <div>
              <p class="eyebrow">
                YOUR SEOUL COURSE
              </p>

              <h2>
                {{ recommendation.duration }}분
                {{ recommendation.categoryLabel }}
                추천
              </h2>

              <p>
                {{
                  recommendation.placeCount
                }}개의 장소를 추천했습니다.
              </p>
            </div>

            <button
              type="button"
              class="button button--secondary"
              :disabled="isLoading"
              @click="
                generateRecommendation({
                  useNewVariant: true,
                })
              "
            >
              다른 코스 추천
            </button>
          </header>

          <div class="recommend-summary">
            <div>
              <span>추천 시간</span>
              <strong>
                {{ recommendation.duration }}분
              </strong>
            </div>

            <div>
              <span>추천 장소</span>
              <strong>
                {{ recommendation.placeCount }}곳
              </strong>
            </div>

            <div>
              <span>장소 체류</span>
              <strong>
                약
                {{ recommendation.totalStayMinutes }}분
              </strong>
            </div>

            <div>
              <span>장소 간 거리</span>
              <strong>
                {{
                  formatDistance(
                    recommendation.totalRouteDistanceKm,
                  ) || '단일 장소'
                }}
              </strong>
            </div>
          </div>

          <div class="recommendation-course-list">
            <RecommendationPlaceCard
              v-for="place in recommendation.places"
              :key="`${place.typeKey}-${place.id}`"
              :place="place"
              :uses-current-location="
                recommendation.usesCurrentLocation
              "
            />
          </div>

          <aside class="recommend-rule-notice">
            <strong>추천 결과 안내</strong>

            <p>
              이 결과는 장소 분류, 데이터 완성도,
              좌표와 직선거리를 조합한 규칙 기반
              추천입니다. 실제 도보 경로, 운영시간,
              휴무일, 입장료와 교통 상황은 반영되지
              않았습니다.
            </p>
          </aside>

          <div
            v-if="recommendation.warnings.length"
            class="place-warning"
          >
            일부 데이터 파일을 불러오지 못했지만
            정상적으로 읽은 데이터로 추천했습니다.
          </div>
        </section>
      </div>
    </section>
  </DefaultLayout>
</template>