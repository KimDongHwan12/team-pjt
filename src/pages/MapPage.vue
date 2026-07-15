<script setup>
import {
  computed,
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import ClusteredPlaceMap from '../components/map/ClusteredPlaceMap.vue'

import {
  DEFAULT_MAP_CATEGORY_KEY,
  MAP_CATEGORY_OPTIONS,
  MAP_LIST_LIMIT,
  MAP_MARKER_LIMIT,
  getMapCategory,
  isMapCategoryKey,
} from '../constants/mapCategories'

import {
  filterMapPlaces,
  loadMapPlacesByCategory,
} from '../services/mapPlaceService'

const route = useRoute()
const router = useRouter()

const mapComponent = ref(null)

const selectedCategoryKey = ref(
  isMapCategoryKey(
    route.query.category,
  )
    ? route.query.category
    : DEFAULT_MAP_CATEGORY_KEY,
)

const keyword = ref('')
const places = ref([])
const selectedPlaceId = ref('')

const isLoading = ref(false)
const errorMessage = ref('')

let latestRequestId = 0

const selectedCategory =
  computed(() => {
    return getMapCategory(
      selectedCategoryKey.value,
    )
  })

const filteredPlaces =
  computed(() => {
    return filterMapPlaces(
      places.value,
      keyword.value,
    )
  })

const mapPlaces = computed(() => {
  return filteredPlaces.value.slice(
    0,
    MAP_MARKER_LIMIT,
  )
})

const listPlaces = computed(() => {
  return filteredPlaces.value.slice(
    0,
    MAP_LIST_LIMIT,
  )
})

const isMarkerLimited =
  computed(() => {
    return (
      filteredPlaces.value.length >
      MAP_MARKER_LIMIT
    )
  })

const isListLimited = computed(() => {
  return (
    filteredPlaces.value.length >
    MAP_LIST_LIMIT
  )
})

const selectedPlace = computed(() => {
  const normalizedId = String(
    selectedPlaceId.value ?? '',
  )

  return places.value.find(
    (place) => {
      return (
        String(place.id) ===
        normalizedId
      )
    },
  ) ?? null
})

const selectedDetailRoute =
  computed(() => {
    if (!selectedPlace.value) {
      return null
    }

    return {
      name: 'place-detail',

      params: {
        id:
          selectedPlace.value.id,
      },

      query: {
        category:
          selectedPlace.value
            .detailCategoryKey,
      },
    }
  })

const loadPlaces = async () => {
  const requestId =
    ++latestRequestId

  isLoading.value = true
  errorMessage.value = ''
  selectedPlaceId.value = ''

  try {
    const result =
      await loadMapPlacesByCategory(
        selectedCategoryKey.value,
      )

    if (
      requestId !==
      latestRequestId
    ) {
      return
    }

    places.value = result
  } catch (error) {
    if (
      requestId !==
      latestRequestId
    ) {
      return
    }

    console.error(
      '지도 장소 데이터를 불러오지 못했습니다.',
      error,
    )

    places.value = []

    errorMessage.value =
      error instanceof Error
        ? error.message
        : '지도 장소 데이터를 불러오지 못했습니다.'
  } finally {
    if (
      requestId ===
      latestRequestId
    ) {
      isLoading.value = false
    }
  }
}

const selectCategory = async (
  categoryKey,
) => {
  if (
    categoryKey ===
    selectedCategoryKey.value
  ) {
    return
  }

  selectedCategoryKey.value =
    categoryKey

  keyword.value = ''
  selectedPlaceId.value = ''

  await router.replace({
    name: 'map',

    query: {
      ...route.query,
      category: categoryKey,
    },
  })
}

const selectPlace = (
  place,
) => {
  selectedPlaceId.value =
    place.id

  mapComponent.value?.focusPlace(
    place.id,
  )
}

const fitResults = () => {
  mapComponent.value
    ?.fitToPlaces()
}

const clearSearch = () => {
  keyword.value = ''
}

watch(
  () => route.query.category,
  (categoryKey) => {
    if (
      isMapCategoryKey(
        categoryKey,
      ) &&
      categoryKey !==
        selectedCategoryKey.value
    ) {
      selectedCategoryKey.value =
        categoryKey
    }
  },
)

watch(
  selectedCategoryKey,
  () => {
    loadPlaces()
  },
  {
    immediate: true,
  },
)

watch(
  filteredPlaces,
  (nextPlaces) => {
    if (
      !selectedPlaceId.value
    ) {
      return
    }

    const selectedStillVisible =
      nextPlaces.some((place) => {
        return (
          String(place.id) ===
          String(
            selectedPlaceId.value,
          )
        )
      })

    if (!selectedStillVisible) {
      selectedPlaceId.value = ''
    }
  },
)
</script>

<template>
  <DefaultLayout>
    <section class="map-explorer-page">
      <div class="page-container">
        <header class="map-explorer-hero">
          <div>
            <p>SEOUL PLACE MAP</p>

            <h1>
              서울의 장소를
              <strong>
                지도에서 한눈에 탐색하기
              </strong>
            </h1>

            <span>
              한국관광공사 서울 관광정보의 좌표를
              카카오 지도에 표시합니다. 카테고리를
              선택하고 장소 목록이나 마커를 눌러
              위치를 확인하세요.
            </span>
          </div>

          <div class="map-explorer-hero__summary">
            <span>
              현재 카테고리
            </span>

            <strong>
              {{
                selectedCategory.label
              }}
            </strong>

            <small>
              좌표 보유 장소
              {{
                places.length.toLocaleString(
                  'ko-KR',
                )
              }}개
            </small>
          </div>
        </header>

        <nav
          class="map-category-filter"
          aria-label="지도 장소 카테고리"
        >
          <button
            v-for="category in MAP_CATEGORY_OPTIONS"
            :key="category.key"
            type="button"
            :class="{
              'map-category-filter__button--active':
                selectedCategoryKey ===
                category.key,
            }"
            :aria-pressed="
              selectedCategoryKey ===
              category.key
            "
            @click="
              selectCategory(
                category.key,
              )
            "
          >
            <span
              :style="{
                background:
                  category.color,
              }"
              aria-hidden="true"
            ></span>

            {{ category.label }}
          </button>
        </nav>

        <section class="map-explorer-toolbar">
          <form
            class="map-explorer-search"
            role="search"
            @submit.prevent
          >
            <label
              for="map-place-search"
              class="sr-only"
            >
              지도 장소 검색
            </label>

            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />

              <path d="m20 20-4-4" />
            </svg>

            <input
              id="map-place-search"
              v-model="keyword"
              type="search"
              placeholder="장소명 또는 주소 검색"
            />

            <button
              v-if="keyword"
              type="button"
              aria-label="검색어 지우기"
              @click="clearSearch"
            >
              ×
            </button>
          </form>

          <div class="map-explorer-toolbar__actions">
            <span>
              검색 결과
              <strong>
                {{
                  filteredPlaces.length
                    .toLocaleString(
                      'ko-KR',
                    )
                }}
              </strong>
              개
            </span>

            <button
              type="button"
              :disabled="
                !mapPlaces.length
              "
              @click="fitResults"
            >
              결과 전체 보기
            </button>
          </div>
        </section>

        <p
          v-if="isMarkerLimited"
          class="map-explorer-limit-notice"
          role="status"
        >
          성능 보호를 위해 지도에는 검색 결과 중
          최대
          {{
            MAP_MARKER_LIMIT
              .toLocaleString('ko-KR')
          }}개를 표시합니다. 검색어를 입력하면
          표시 범위를 줄일 수 있습니다.
        </p>

        <p
          v-if="errorMessage"
          class="map-explorer-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <div class="map-explorer-layout">
          <main class="map-explorer-map-panel">
            <div
              v-if="isLoading"
              class="map-explorer-loading"
              role="status"
            >
              <span></span>

              <strong>
                {{
                  selectedCategory.label
                }}
                데이터를 불러오는 중입니다.
              </strong>
            </div>

            <ClusteredPlaceMap
              v-else
              ref="mapComponent"
              :places="mapPlaces"
              :selected-place-id="
                selectedPlaceId
              "
              :level="8"
              height="640px"
              @select="selectPlace"
              @error="
                errorMessage =
                  $event instanceof Error
                    ? $event.message
                    : '지도를 표시하지 못했습니다.'
              "
            />

            <article
              v-if="selectedPlace"
              class="map-selected-place"
            >
              <img
                v-if="
                  selectedPlace.thumbnail
                "
                :src="
                  selectedPlace.thumbnail
                "
                :alt="
                  `${selectedPlace.title} 이미지`
                "
              />

              <div
                v-else
                class="map-selected-place__placeholder"
                aria-hidden="true"
              >
                MAP
              </div>

              <div class="map-selected-place__content">
                <span>
                  {{
                    selectedPlace
                      .categoryLabel
                  }}
                </span>

                <h2>
                  {{ selectedPlace.title }}
                </h2>

                <p>
                  {{ selectedPlace.address }}
                </p>

                <RouterLink
                  v-if="
                    selectedDetailRoute
                  "
                  :to="
                    selectedDetailRoute
                  "
                >
                  장소 상세 보기
                  <span aria-hidden="true">
                    →
                  </span>
                </RouterLink>
              </div>

              <button
                type="button"
                aria-label="선택 장소 정보 닫기"
                @click="
                  selectedPlaceId = ''
                "
              >
                ×
              </button>
            </article>
          </main>

          <aside class="map-place-list-panel">
            <header>
              <div>
                <p>PLACE LIST</p>

                <h2>
                  {{
                    selectedCategory.label
                  }}
                  장소
                </h2>
              </div>

              <span>
                최대
                {{ MAP_LIST_LIMIT }}개
              </span>
            </header>

            <div
              v-if="
                !isLoading &&
                listPlaces.length
              "
              class="map-place-list"
            >
              <button
                v-for="place in listPlaces"
                :key="place.id"
                type="button"
                :class="{
                  'map-place-list__item--selected':
                    String(
                      selectedPlaceId,
                    ) ===
                    String(place.id),
                }"
                @click="
                  selectPlace(place)
                "
              >
                <span
                  class="map-place-list__marker"
                  :style="{
                    borderColor:
                      place.color,

                    background:
                      String(
                        selectedPlaceId,
                      ) ===
                      String(place.id)
                        ? place.color
                        : '#ffffff',
                  }"
                  aria-hidden="true"
                ></span>

                <span class="map-place-list__content">
                  <strong>
                    {{ place.title }}
                  </strong>

                  <small>
                    {{ place.address }}
                  </small>
                </span>

                <span
                  class="map-place-list__arrow"
                  aria-hidden="true"
                >
                  →
                </span>
              </button>
            </div>

            <div
              v-else-if="!isLoading"
              class="map-place-list__empty"
            >
              <strong>
                검색 결과가 없습니다.
              </strong>

              <p>
                다른 장소명이나 주소로 검색해
                주세요.
              </p>
            </div>

            <footer
              v-if="isListLimited"
            >
              전체
              {{
                filteredPlaces.length
                  .toLocaleString(
                    'ko-KR',
                  )
              }}개 중 처음
              {{ MAP_LIST_LIMIT }}개를 표시합니다.
            </footer>
          </aside>
        </div>
      </div>
    </section>
  </DefaultLayout>
</template>

<style scoped>
.map-explorer-page {
  min-height: 75vh;
  padding: 25px 0 110px;
}

.map-explorer-hero {
  display: grid;
  min-width: 0;
  min-height: 235px;
  padding: 37px 41px;
  grid-template-columns:
    minmax(0, 1fr)
    220px;
  align-items: center;
  gap: 38px;
  overflow: hidden;
  border: 1px solid #dbeafe;
  border-radius: 23px;
  background:
    radial-gradient(
      circle at 87% 7%,
      rgba(255, 255, 255, 0.9),
      transparent 29%
    ),
    linear-gradient(
      125deg,
      #f8fbff,
      #eaf2ff
    );
  box-shadow:
    0 18px 50px
    rgba(37, 99, 235, 0.1);
}

.map-explorer-hero > div {
  min-width: 0;
}

.map-explorer-hero p,
.map-place-list-panel
  > header p {
  margin: 0 0 7px;
  color: #2563eb;
  font-size: 0.58rem;
  font-weight: 900;
  letter-spacing: 0.12em;
}

.map-explorer-hero h1 {
  margin: 0;
  color: #0f172a;
  font-size:
    clamp(
      2.35rem,
      4.4vw,
      4.15rem
    );
  font-weight: 900;
  letter-spacing: -0.07em;
  line-height: 1.08;
  word-break: keep-all;
}

.map-explorer-hero h1 strong {
  display: block;
  color: #2563eb;
  font-weight: inherit;
}

.map-explorer-hero
  > div
  > span {
  display: block;
  max-width: 720px;
  margin-top: 16px;
  color: #64748b;
  font-size: 0.72rem;
  line-height: 1.75;
  word-break: keep-all;
}

.map-explorer-hero__summary {
  display: flex;
  min-height: 145px;
  padding: 20px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  border: 1px solid
    rgba(255, 255, 255, 0.95);
  border-radius: 18px;
  background:
    rgba(255, 255, 255, 0.9);
  box-shadow:
    0 15px 35px
    rgba(37, 99, 235, 0.11);
  text-align: center;
}

.map-explorer-hero__summary
  > span {
  color: #64748b;
  font-size: 0.54rem;
}

.map-explorer-hero__summary
  strong {
  margin: 9px 0 6px;
  color: #2563eb;
  font-size: 1.08rem;
  font-weight: 900;
}

.map-explorer-hero__summary
  small {
  color: #94a3b8;
  font-size: 0.51rem;
}

.map-category-filter {
  display: flex;
  margin-top: 17px;
  padding: 10px;
  gap: 7px;
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 15px;
  background: #ffffff;
  scrollbar-width: thin;
}

.map-category-filter button {
  display: inline-flex;
  min-height: 40px;
  padding: 0 13px;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  background: #ffffff;
  color: #475569;
  font-size: 0.6rem;
  font-weight: 800;
}

.map-category-filter button > span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.map-category-filter
  .map-category-filter__button--active {
  border-color: #2563eb;
  background: #eff6ff;
  color: #1d4ed8;
  box-shadow:
    0 5px 12px
    rgba(37, 99, 235, 0.1);
}

.map-explorer-toolbar {
  display: flex;
  min-width: 0;
  margin-top: 12px;
  padding: 11px;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #ffffff;
}

.map-explorer-search {
  display: grid;
  width: min(520px, 100%);
  min-width: 0;
  min-height: 43px;
  grid-template-columns:
    20px
    minmax(0, 1fr)
    auto;
  align-items: center;
  gap: 8px;
  padding: 0 11px;
  border: 1px solid #dbeafe;
  border-radius: 10px;
  background: #f8fafc;
}

.map-explorer-search:focus-within {
  border-color: #2563eb;
  background: #ffffff;
  box-shadow:
    0 0 0 4px
    rgba(37, 99, 235, 0.08);
}

.map-explorer-search svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: #64748b;
  stroke-width: 1.8;
}

.map-explorer-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #0f172a;
  font-size: 0.64rem;
}

.map-explorer-search button {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: #e2e8f0;
  color: #475569;
}

.map-explorer-toolbar__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 11px;
}

.map-explorer-toolbar__actions
  > span {
  color: #64748b;
  font-size: 0.56rem;
}

.map-explorer-toolbar__actions
  strong {
  color: #2563eb;
}

.map-explorer-toolbar__actions
  button {
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid #2563eb;
  border-radius: 9px;
  background: #2563eb;
  color: #ffffff;
  font-size: 0.57rem;
  font-weight: 850;
}

.map-explorer-toolbar__actions
  button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.map-explorer-limit-notice,
.map-explorer-error {
  margin: 11px 0 0;
  padding: 11px 13px;
  border-radius: 10px;
  font-size: 0.56rem;
  line-height: 1.55;
}

.map-explorer-limit-notice {
  border: 1px solid #fde68a;
  background: #fffbeb;
  color: #92400e;
}

.map-explorer-error {
  border: 1px solid #fecaca;
  background: #fff7f7;
  color: #b91c1c;
}

.map-explorer-layout {
  display: grid;
  min-width: 0;
  margin-top: 13px;
  grid-template-columns:
    minmax(0, 1fr)
    330px;
  align-items: start;
  gap: 14px;
}

.map-explorer-map-panel {
  position: relative;
  min-width: 0;
}

.map-explorer-loading {
  display: flex;
  min-height: 640px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  border: 1px solid #dbeafe;
  border-radius: 18px;
  background: #f8fbff;
}

.map-explorer-loading span {
  width: 35px;
  height: 35px;
  border: 4px solid #bfdbfe;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation:
    map-data-spinner
    0.85s linear infinite;
}

.map-explorer-loading strong {
  margin-top: 13px;
  color: #334155;
  font-size: 0.7rem;
}

.map-selected-place {
  position: absolute;
  z-index: 40;
  right: 16px;
  bottom: 16px;
  left: 16px;
  display: grid;
  min-width: 0;
  min-height: 105px;
  padding: 11px;
  grid-template-columns:
    96px
    minmax(0, 1fr)
    31px;
  align-items: center;
  gap: 12px;
  border: 1px solid
    rgba(255, 255, 255, 0.94);
  border-radius: 15px;
  background:
    rgba(255, 255, 255, 0.96);
  box-shadow:
    0 18px 45px
    rgba(15, 23, 42, 0.22);
  backdrop-filter: blur(12px);
}

.map-selected-place > img,
.map-selected-place__placeholder {
  width: 96px;
  height: 82px;
  object-fit: cover;
  border-radius: 11px;
}

.map-selected-place__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eff6ff;
  color: #2563eb;
  font-size: 0.62rem;
  font-weight: 900;
}

.map-selected-place__content {
  min-width: 0;
}

.map-selected-place__content
  > span {
  color: #2563eb;
  font-size: 0.5rem;
  font-weight: 850;
}

.map-selected-place__content h2 {
  overflow: hidden;
  margin: 5px 0 0;
  color: #0f172a;
  font-size: 0.77rem;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-selected-place__content p {
  overflow: hidden;
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.54rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-selected-place__content a {
  display: inline-flex;
  margin-top: 9px;
  align-items: center;
  gap: 7px;
  color: #2563eb;
  font-size: 0.55rem;
  font-weight: 850;
  text-decoration: none;
}

.map-selected-place
  > button {
  align-self: start;
  width: 31px;
  height: 31px;
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: #ffffff;
  color: #64748b;
}

.map-place-list-panel {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  border-radius: 17px;
  background: #ffffff;
  box-shadow:
    0 13px 34px
    rgba(15, 23, 42, 0.08);
}

.map-place-list-panel
  > header {
  display: flex;
  min-height: 79px;
  padding: 17px;
  align-items: center;
  justify-content: space-between;
  gap: 13px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.map-place-list-panel
  > header h2 {
  margin: 0;
  color: #0f172a;
  font-size: 0.84rem;
  font-weight: 850;
}

.map-place-list-panel
  > header
  > span {
  color: #64748b;
  font-size: 0.49rem;
  white-space: nowrap;
}

.map-place-list {
  max-height: 520px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.map-place-list__item {
  display: grid;
  width: 100%;
  min-width: 0;
  min-height: 70px;
  padding: 11px 13px;
  grid-template-columns:
    18px
    minmax(0, 1fr)
    27px;
  align-items: center;
  gap: 10px;
  border: 0;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
  color: inherit;
  text-align: left;
}

.map-place-list__item:hover,
.map-place-list__item--selected {
  background: #f8fbff;
  box-shadow:
    inset 3px 0 0 #2563eb;
}

.map-place-list__marker {
  width: 15px;
  height: 15px;
  border: 3px solid;
  border-radius: 50%;
}

.map-place-list__content {
  min-width: 0;
}

.map-place-list__content strong {
  display: block;
  overflow: hidden;
  color: #0f172a;
  font-size: 0.59rem;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-place-list__content small {
  display: block;
  overflow: hidden;
  margin-top: 5px;
  color: #64748b;
  font-size: 0.49rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-place-list__arrow {
  display: inline-flex;
  width: 27px;
  height: 27px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #eff6ff;
  color: #2563eb;
}

.map-place-list__empty {
  display: flex;
  min-height: 260px;
  padding: 20px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;
}

.map-place-list__empty strong {
  color: #334155;
  font-size: 0.68rem;
}

.map-place-list__empty p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.54rem;
}

.map-place-list-panel
  > footer {
  padding: 11px 14px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #64748b;
  font-size: 0.49rem;
  line-height: 1.5;
}

@keyframes map-data-spinner {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 1020px) {
  .map-explorer-layout {
    grid-template-columns: 1fr;
  }

  .map-place-list {
    max-height: 390px;
  }
}

@media (max-width: 720px) {
  .map-explorer-page {
    padding-top: 17px;
  }

  .map-explorer-hero {
    min-height: 0;
    padding: 27px 20px;
    grid-template-columns: 1fr;
    border-radius: 18px;
  }

  .map-explorer-hero h1 {
    font-size: 2.2rem;
  }

  .map-explorer-hero__summary {
    min-height: 110px;
    max-width: 280px;
  }

  .map-explorer-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .map-explorer-search {
    width: 100%;
  }

  .map-explorer-search input {
    font-size: 16px;
  }

  .map-explorer-toolbar__actions {
    justify-content: space-between;
  }

  .map-selected-place {
    right: 10px;
    bottom: 10px;
    left: 10px;
    grid-template-columns:
      72px
      minmax(0, 1fr)
      29px;
  }

  .map-selected-place > img,
  .map-selected-place__placeholder {
    width: 72px;
    height: 72px;
  }
}

@media (max-width: 430px) {
  .map-selected-place {
    grid-template-columns:
      minmax(0, 1fr)
      29px;
  }

  .map-selected-place > img,
  .map-selected-place__placeholder {
    display: none;
  }

  .map-selected-place__content h2,
  .map-selected-place__content p {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}

@media (prefers-reduced-motion: reduce) {
  .map-explorer-loading span {
    animation: none;
  }
}
</style>