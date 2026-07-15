<script setup>
import {
  computed,
  ref,
  watch,
} from 'vue'

import {
  useRoute,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import PlaceMiniMap from '../components/map/PlaceMiniMap.vue'
import PlaceImage from '../components/place/PlaceImage.vue'
import PlaceCard from '../components/place/PlaceCard.vue'

import RatingSummary from '../components/rating/RatingSummary.vue'
import PlaceRatingPanel from '../components/rating/PlaceRatingPanel.vue'

import {
  loadAllPlaceCategories,
} from '../services/seoulDataService'

const RELATED_PLACE_LIMIT = 4

const route = useRoute()

const allPlaces = ref([])
const place = ref(null)
const dataErrors = ref([])

const isLoading = ref(true)
const errorMessage = ref('')

const activeImageIndex = ref(0)

const requestedPlaceId = computed(() => {
  return String(
    route.params.id ?? '',
  ).trim()
})

const requestedCategoryKey = computed(() => {
  return String(
    route.query.category ?? '',
  ).trim()
})

const imageCandidates = computed(() => {
  if (!place.value) {
    return []
  }

  const candidates = [
    place.value.originalImageUrl,
    place.value.imageUrl,
  ]
    .map((imageUrl) => {
      return String(imageUrl ?? '').trim()
    })
    .filter(Boolean)

  return [
    ...new Set(candidates),
  ]
})

const activeImageUrl = computed(() => {
  return (
    imageCandidates.value[
      activeImageIndex.value
    ] ?? ''
  )
})

const latitude = computed(() => {
  const value = Number(
    place.value?.latitude,
  )

  return Number.isFinite(value)
    ? value
    : null
})

const longitude = computed(() => {
  const value = Number(
    place.value?.longitude,
  )

  return Number.isFinite(value)
    ? value
    : null
})

const hasValidCoordinate = computed(() => {
  return (
    latitude.value !== null &&
    longitude.value !== null
  )
})

const coordinateText = computed(() => {
  if (!hasValidCoordinate.value) {
    return '좌표 정보 없음'
  }

  return [
    latitude.value.toFixed(6),
    longitude.value.toFixed(6),
  ].join(', ')
})

const mapUrl = computed(() => {
  if (!hasValidCoordinate.value) {
    return ''
  }

  const query = encodeURIComponent(
    `${latitude.value},${longitude.value}`,
  )

  return [
    'https://www.google.com/maps/search/',
    `?api=1&query=${query}`,
  ].join('')
})

const telephoneHref = computed(() => {
  const telephone = String(
    place.value?.telephone ?? '',
  ).trim()

  if (!telephone) {
    return ''
  }

  const normalizedTelephone =
    telephone.replace(
      /[^\d+]/g,
      '',
    )

  return normalizedTelephone
    ? `tel:${normalizedTelephone}`
    : ''
})

const categoryListRoute = computed(() => {
  if (!place.value?.typeKey) {
    return {
      name: 'places',
    }
  }

  return {
    name: 'places',

    query: {
      category: place.value.typeKey,
    },
  }
})

const placeAddress = computed(() => {
  return String(
    place.value?.address ??
      place.value?.primaryAddress ??
      '',
  ).trim()
})

const secondaryAddress = computed(() => {
  const value = String(
    place.value?.secondaryAddress ??
      '',
  ).trim()

  if (
    !value ||
    value === placeAddress.value
  ) {
    return ''
  }

  return value
})

const formatSourceDate = (value) => {
  const normalizedValue = String(
    value ?? '',
  )
    .replace(/\D/g, '')
    .trim()

  if (normalizedValue.length < 8) {
    return '정보 없음'
  }

  const year = normalizedValue.slice(0, 4)
  const month = normalizedValue.slice(4, 6)
  const day = normalizedValue.slice(6, 8)

  return `${year}.${month}.${day}`
}

const modifiedDateText = computed(() => {
  return formatSourceDate(
    place.value?.modifiedAt ||
      place.value?.createdAt,
  )
})

const sourceCodeText = computed(() => {
  const contentTypeId = String(
    place.value?.contentTypeId ?? '',
  ).trim()

  return (
    contentTypeId ||
    String(
      place.value?.typeKey ?? '',
    ).trim() ||
    '정보 없음'
  )
})

const copyrightCodeText = computed(() => {
  const code = String(
    place.value?.copyrightDivisionCode ??
      place.value?.copyrightCode ??
      '',
  ).trim()

  return code || '정보 없음'
})

const calculatePlaceQuality = (
  targetPlace,
) => {
  return [
    targetPlace.imageUrl,
    targetPlace.address,
    targetPlace.telephone,
    targetPlace.hasCoordinate,
  ].filter(Boolean).length
}

const relatedPlaces = computed(() => {
  if (!place.value) {
    return []
  }

  return allPlaces.value
    .filter((candidate) => {
      return (
        String(candidate.id) !==
          String(place.value.id) &&
        candidate.typeKey ===
          place.value.typeKey
      )
    })
    .sort((firstPlace, secondPlace) => {
      return (
        calculatePlaceQuality(
          secondPlace,
        ) -
          calculatePlaceQuality(
            firstPlace,
          ) ||
        firstPlace.title.localeCompare(
          secondPlace.title,
          'ko',
        )
      )
    })
    .slice(
      0,
      RELATED_PLACE_LIMIT,
    )
})

const selectImage = (index) => {
  if (
    index < 0 ||
    index >= imageCandidates.value.length
  ) {
    return
  }

  activeImageIndex.value = index
}

const findRequestedPlace = (
  places,
) => {
  const id = requestedPlaceId.value
  const categoryKey =
    requestedCategoryKey.value

  if (!id) {
    return null
  }

  if (categoryKey) {
    const exactPlace = places.find(
      (candidate) => {
        return (
          String(candidate.id) === id &&
          candidate.typeKey ===
            categoryKey
        )
      },
    )

    if (exactPlace) {
      return exactPlace
    }
  }

  return (
    places.find((candidate) => {
      return (
        String(candidate.id) === id
      )
    }) ?? null
  )
}

const loadPlaceDetail = async () => {
  isLoading.value = true
  errorMessage.value = ''
  dataErrors.value = []
  place.value = null
  activeImageIndex.value = 0

  try {
    const result =
      await loadAllPlaceCategories()

    const loadedPlaces = Array.isArray(
      result.places,
    )
      ? result.places
      : []

    allPlaces.value = loadedPlaces

    dataErrors.value = Array.isArray(
      result.errors,
    )
      ? result.errors
      : []

    place.value =
      findRequestedPlace(
        loadedPlaces,
      )
  } catch (error) {
    console.error(
      '장소 상세 데이터를 불러오지 못했습니다.',
      error,
    )

    allPlaces.value = []
    place.value = null

    errorMessage.value =
      error instanceof Error
        ? error.message
        : '장소 상세 데이터를 불러오지 못했습니다.'
  } finally {
    isLoading.value = false
  }
}

watch(
  [
    requestedPlaceId,
    requestedCategoryKey,
  ],
  loadPlaceDetail,
  {
    immediate: true,
  },
)
</script>

<template>
  <DefaultLayout>
    <section class="place-detail-dashboard-page">
      <div class="page-container">
        <section
          v-if="isLoading"
          class="place-detail-loading"
          aria-label="장소 상세 정보를 불러오는 중"
        >
          <div class="place-detail-loading__summary">
            <span></span>
            <strong></strong>
            <p></p>
            <p></p>
          </div>

          <div class="place-detail-loading__image"></div>

          <div class="place-detail-loading__content">
            <span
              v-for="index in 4"
              :key="index"
            ></span>
          </div>
        </section>

        <section
          v-else-if="errorMessage"
          class="place-detail-state-card"
        >
          <div class="place-detail-state-card__icon">
            !
          </div>

          <h1>
            장소 정보를 불러오지 못했습니다.
          </h1>

          <p>{{ errorMessage }}</p>

          <button
            type="button"
            class="dashboard-primary-link"
            @click="loadPlaceDetail"
          >
            다시 불러오기
          </button>
        </section>

        <section
          v-else-if="!place"
          class="place-detail-state-card"
        >
          <div class="place-detail-state-card__icon">
            ⌕
          </div>

          <h1>
            장소를 찾을 수 없습니다.
          </h1>

          <p>
            요청한 장소가 현재 연결된 서울
            데이터에 존재하지 않습니다.
          </p>

          <RouterLink
            to="/places"
            class="dashboard-primary-link"
          >
            전체 장소 보기
          </RouterLink>
        </section>

        <template v-else>
          <nav
            class="place-detail-breadcrumb"
            aria-label="현재 위치"
          >
            <RouterLink to="/">
              홈
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <RouterLink to="/places">
              장소 탐색
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <RouterLink
              :to="categoryListRoute"
            >
              {{ place.typeLabel }}
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <strong>
              {{ place.title }}
            </strong>
          </nav>

          <div
            v-if="dataErrors.length"
            class="places-data-warning"
            role="status"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
            >
              <path d="M12 9v4" />
              <path d="M12 17h.01" />

              <path
                d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"
              />
            </svg>

            <div>
              <strong>
                일부 서울 데이터를 불러오지
                못했습니다.
              </strong>

              <p>
                현재 장소와 정상적으로 읽은
                관련 장소만 표시합니다.
              </p>
            </div>
          </div>

          <header class="place-detail-hero">
            <div class="place-detail-hero__summary">
              <div class="place-detail-hero__badges">
                <RouterLink
                  :to="categoryListRoute"
                  class="place-detail-category-badge"
                >
                  {{ place.typeLabel }}
                </RouterLink>

                <span
                  v-if="
                    place.hasCoordinate &&
                    place.isCoordinateInSeoul
                  "
                  class="place-detail-coordinate-badge"
                >
                  서울 좌표 확인
                </span>
              </div>

              <h1>{{ place.title }}</h1>

              <p class="place-detail-hero__address">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
                  />

                  <circle
                    cx="12"
                    cy="10"
                    r="2.5"
                  />
                </svg>

                <span>
                  {{
                    placeAddress ||
                    '주소 정보 없음'
                  }}
                </span>
              </p>

              <RatingSummary
                :poi-id="place.id"
              />

              <div class="place-detail-hero__actions">
                <a
                  v-if="mapUrl"
                  :href="mapUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="dashboard-primary-link"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3-6-3Z"
                    />

                    <path d="M9 3v15" />
                    <path d="M15 6v15" />
                  </svg>

                  지도에서 보기
                </a>

                <a
                  v-if="telephoneHref"
                  :href="telephoneHref"
                  class="dashboard-secondary-link"
                >
                  전화 연결
                </a>

                <RouterLink
                  :to="categoryListRoute"
                  class="dashboard-secondary-link"
                >
                  같은 분류 보기
                </RouterLink>
              </div>

              <p class="place-detail-hero__notice">
                실제 운영시간, 가격, 휴무일과
                예약 가능 여부는 제공 데이터에
                없으면 안내하지 않습니다.
              </p>
            </div>

            <div class="place-detail-gallery">
              <div class="place-detail-gallery__main">
                <PlaceImage
                  :src="activeImageUrl"
                  :alt="`${place.title} 대표 이미지`"
                />

                <span class="place-detail-gallery__label">
                  한국관광공사 제공 이미지
                </span>
              </div>

              <div
                v-if="imageCandidates.length > 1"
                class="place-detail-gallery__thumbnails"
              >
                <button
                  v-for="(
                    imageUrl,
                    index
                  ) in imageCandidates"
                  :key="imageUrl"
                  type="button"
                  :class="{
                    'place-detail-gallery__thumbnail--active':
                      activeImageIndex === index,
                  }"
                  :aria-label="`${index + 1}번째 이미지 보기`"
                  @click="selectImage(index)"
                >
                  <PlaceImage
                    :src="imageUrl"
                    :alt="`${place.title} ${index + 1}번째 이미지`"
                  />
                </button>
              </div>

              <div
                v-else
                class="place-detail-gallery__single-note"
              >
                <strong>
                  대표 이미지
                </strong>

                <span>
                  현재 데이터에 제공된 이미지만
                  표시합니다.
                </span>
              </div>
            </div>
          </header>

          <section class="place-detail-main-grid">
            <div class="place-detail-information-column">
              <article class="place-detail-dashboard-card">
                <header class="place-detail-card-header">
                  <div>
                    <p>PLACE INFORMATION</p>

                    <h2>장소 기본 정보</h2>
                  </div>

                  <RouterLink
                    :to="categoryListRoute"
                  >
                    {{ place.typeLabel }}
                  </RouterLink>
                </header>

                <dl class="place-detail-info-grid">
                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ⌖
                      </span>

                      주소
                    </dt>

                    <dd>
                      {{
                        placeAddress ||
                        '주소 정보 없음'
                      }}

                      <small
                        v-if="secondaryAddress"
                      >
                        {{ secondaryAddress }}
                      </small>
                    </dd>
                  </div>

                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ☎
                      </span>

                      전화번호
                    </dt>

                    <dd>
                      <a
                        v-if="telephoneHref"
                        :href="telephoneHref"
                      >
                        {{ place.telephone }}
                      </a>

                      <span v-else>
                        전화 정보 없음
                      </span>
                    </dd>
                  </div>

                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ◎
                      </span>

                      좌표
                    </dt>

                    <dd>
                      {{ coordinateText }}

                      <a
                        v-if="mapUrl"
                        :href="mapUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        외부 지도에서 확인
                      </a>
                    </dd>
                  </div>

                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ▦
                      </span>

                      데이터 분류
                    </dt>

                    <dd>
                      {{ place.typeLabel }}

                      <small>
                        코드:
                        {{ sourceCodeText }}
                      </small>
                    </dd>
                  </div>

                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ◷
                      </span>

                      데이터 수정일
                    </dt>

                    <dd>
                      {{ modifiedDateText }}
                    </dd>
                  </div>

                  <div class="place-detail-info-item">
                    <dt>
                      <span aria-hidden="true">
                        ©
                      </span>

                      저작권 구분
                    </dt>

                    <dd>
                      {{ copyrightCodeText }}
                    </dd>
                  </div>
                </dl>
              </article>
              <PlaceMiniMap
                :place="place"
                height="360px"
              />
              <article class="place-detail-dashboard-card">
                <header class="place-detail-card-header">
                  <div>
                    <p>DATA POLICY</p>

                    <h2>
                      공공데이터 이용 안내
                    </h2>
                  </div>

                  <RouterLink to="/data-sources">
                    출처 확인
                  </RouterLink>
                </header>

                <div class="place-detail-data-guide">
                  <div class="place-detail-data-guide__icon">
                    i
                  </div>

                  <div>
                    <strong>
                      한국관광공사 TourAPI 4.0
                    </strong>

                    <p>
                      이 장소 정보는 제공받은
                      서울 관광 JSON의 원본 값을
                      화면 표시용으로 정규화해
                      사용합니다.
                    </p>
                  </div>
                </div>

                <ul class="place-detail-policy-list">
                  <li>
                    원본 JSON 내용을 직접
                    수정하지 않습니다.
                  </li>

                  <li>
                    데이터에 없는 운영시간,
                    가격, 휴무일과 예약 정보를
                    추정하지 않습니다.
                  </li>

                  <li>
                    방문 전 운영 기관의 공식
                    정보를 다시 확인해야 합니다.
                  </li>
                </ul>
              </article>
            </div>

            <aside class="place-detail-rating-column">
              <div class="place-detail-rating-sticky">
                <PlaceRatingPanel
                  :poi-id="place.id"
                  :place-title="place.title"
                />
              </div>
            </aside>
          </section>

          <section
            v-if="relatedPlaces.length"
            class="place-detail-related-section"
          >
            <header class="place-detail-related-header">
              <div>
                <p>RELATED PLACES</p>

                <h2>
                  같은 분류의 다른 장소
                </h2>

                <span>
                  {{ place.typeLabel }} 데이터에서
                  함께 살펴볼 장소입니다.
                </span>
              </div>

              <RouterLink
                :to="categoryListRoute"
              >
                전체 {{ place.typeLabel }} 보기

                <span aria-hidden="true">
                  →
                </span>
              </RouterLink>
            </header>

            <div class="place-detail-related-grid">
              <PlaceCard
                v-for="relatedPlace in relatedPlaces"
                :key="`${relatedPlace.typeKey}-${relatedPlace.id}`"
                :place="relatedPlace"
              />
            </div>
          </section>

          <div class="place-detail-bottom-actions">
            <RouterLink
              to="/places"
              class="dashboard-secondary-link"
            >
              전체 장소 목록
            </RouterLink>

            <RouterLink
              :to="{
                name: 'recommend',

                query: {
                  category: place.typeKey,
                },
              }"
              class="dashboard-primary-link"
            >
              추천 코스 만들기

              <span aria-hidden="true">
                →
              </span>
            </RouterLink>
          </div>
        </template>
      </div>
    </section>
  </DefaultLayout>
</template>