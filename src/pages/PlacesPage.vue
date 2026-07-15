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
import PlaceCard from '../components/place/PlaceCard.vue'
import PaginationControls from '../components/place/PaginationControls.vue'

import {
  SEOUL_DATA_FILES,
} from '../constants/dataFiles'

import {
  loadAllPlaceCategories,
} from '../services/seoulDataService'

import {
  normalizeSearchText,
} from '../utils/text'

const PAGE_SIZE = 12

const SORT_OPTIONS = Object.freeze([
  {
    value: 'recommended',
    label: '추천순',
  },
  {
    value: 'title',
    label: '이름순',
  },
  {
    value: 'latest',
    label: '최근 수정순',
  },
])

const VALID_SORT_VALUES = new Set(
  SORT_OPTIONS.map((option) => option.value),
)

const VALID_CATEGORY_VALUES = new Set(
  SEOUL_DATA_FILES.map((source) => source.key),
)

const route = useRoute()
const router = useRouter()

const places = ref([])
const dataErrors = ref([])

const isLoading = ref(true)
const loadErrorMessage = ref('')

const searchInput = ref('')

const selectedCategory = computed(() => {
  const category = String(
    route.query.category ?? '',
  ).trim()

  return VALID_CATEGORY_VALUES.has(category)
    ? category
    : 'all'
})

const appliedKeyword = computed(() => {
  return String(
    route.query.q ?? '',
  ).trim()
})

const selectedSort = computed(() => {
  const sort = String(
    route.query.sort ?? '',
  ).trim()

  return VALID_SORT_VALUES.has(sort)
    ? sort
    : 'recommended'
})

const currentPage = computed(() => {
  const page = Number.parseInt(
    String(route.query.page ?? '1'),
    10,
  )

  return Number.isInteger(page) && page > 0
    ? page
    : 1
})

watch(
  appliedKeyword,
  (keyword) => {
    searchInput.value = keyword
  },
  {
    immediate: true,
  },
)

const categoryOptions = computed(() => {
  return [
    {
      key: 'all',
      label: '전체',
      count: places.value.length,
    },

    ...SEOUL_DATA_FILES.map((source) => {
      const categoryCount =
        places.value.filter((place) => {
          return place.typeKey === source.key
        }).length

      return {
        key: source.key,
        label:
          source.shortLabel ||
          source.label,
        count: categoryCount,
      }
    }),
  ]
})

const categoryFilteredPlaces = computed(() => {
  if (selectedCategory.value === 'all') {
    return places.value
  }

  return places.value.filter((place) => {
    return (
      place.typeKey ===
      selectedCategory.value
    )
  })
})

const searchedPlaces = computed(() => {
  const normalizedKeyword =
    normalizeSearchText(
      appliedKeyword.value,
    )

  if (!normalizedKeyword) {
    return categoryFilteredPlaces.value
  }

  return categoryFilteredPlaces.value.filter(
    (place) => {
      const searchableText =
        normalizeSearchText(
          [
            place.title,
            place.address,
            place.primaryAddress,
            place.secondaryAddress,
            place.typeLabel,
            place.telephone,
          ]
            .filter(Boolean)
            .join(' '),
        )

      return searchableText.includes(
        normalizedKeyword,
      )
    },
  )
})

const getModifiedDateValue = (place) => {
  const rawValue = String(
    place.modifiedAt ||
    place.createdAt ||
    '',
  )

  const numericDate = rawValue.replace(
    /\D/g,
    '',
  )

  return numericDate
}

const sortedPlaces = computed(() => {
  const indexedPlaces =
    searchedPlaces.value.map(
      (place, originalIndex) => ({
        place,
        originalIndex,
      }),
    )

  if (selectedSort.value === 'title') {
    return indexedPlaces
      .sort((firstItem, secondItem) => {
        return (
          firstItem.place.title.localeCompare(
            secondItem.place.title,
            'ko',
          ) ||
          firstItem.originalIndex -
            secondItem.originalIndex
        )
      })
      .map((item) => item.place)
  }

  if (selectedSort.value === 'latest') {
    return indexedPlaces
      .sort((firstItem, secondItem) => {
        const firstDate =
          getModifiedDateValue(
            firstItem.place,
          )

        const secondDate =
          getModifiedDateValue(
            secondItem.place,
          )

        return (
          secondDate.localeCompare(
            firstDate,
          ) ||
          firstItem.place.title.localeCompare(
            secondItem.place.title,
            'ko',
          )
        )
      })
      .map((item) => item.place)
  }

  return indexedPlaces
    .sort((firstItem, secondItem) => {
      return (
        firstItem.originalIndex -
        secondItem.originalIndex
      )
    })
    .map((item) => item.place)
})

const totalResultCount = computed(() => {
  return sortedPlaces.value.length
})

const totalPages = computed(() => {
  return Math.ceil(
    totalResultCount.value /
    PAGE_SIZE,
  )
})

const visiblePlaces = computed(() => {
  const startIndex =
    (currentPage.value - 1) *
    PAGE_SIZE

  return sortedPlaces.value.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  )
})

const visibleRangeText = computed(() => {
  if (totalResultCount.value === 0) {
    return '0개'
  }

  const start =
    (currentPage.value - 1) *
      PAGE_SIZE +
    1

  const end = Math.min(
    start + PAGE_SIZE - 1,
    totalResultCount.value,
  )

  return `${start.toLocaleString(
    'ko-KR',
  )}–${end.toLocaleString(
    'ko-KR',
  )}개`
})

const selectedCategoryLabel = computed(() => {
  if (selectedCategory.value === 'all') {
    return '전체 장소'
  }

  return (
    SEOUL_DATA_FILES.find((source) => {
      return (
        source.key ===
        selectedCategory.value
      )
    })?.label ?? '선택한 분류'
  )
})

const hasActiveFilters = computed(() => {
  return (
    selectedCategory.value !== 'all' ||
    Boolean(appliedKeyword.value) ||
    selectedSort.value !== 'recommended'
  )
})

const createQuery = (patch) => {
  const nextQuery = {
    ...route.query,
    ...patch,
  }

  Object.keys(nextQuery).forEach((key) => {
    const value = nextQuery[key]

    if (
      value === '' ||
      value === undefined ||
      value === null
    ) {
      delete nextQuery[key]
    }
  })

  return nextQuery
}

const submitSearch = async () => {
  await router.push({
    name: 'places',

    query: createQuery({
      q: searchInput.value.trim(),
      page: '',
    }),
  })
}

const clearSearch = async () => {
  searchInput.value = ''

  await router.push({
    name: 'places',

    query: createQuery({
      q: '',
      page: '',
    }),
  })
}

const changeCategory = async (
  categoryKey,
) => {
  await router.push({
    name: 'places',

    query: createQuery({
      category:
        categoryKey === 'all'
          ? ''
          : categoryKey,

      page: '',
    }),
  })
}

const changeSort = async (event) => {
  const nextSort = event.target.value

  await router.push({
    name: 'places',

    query: createQuery({
      sort:
        nextSort === 'recommended'
          ? ''
          : nextSort,

      page: '',
    }),
  })
}

const changePage = async (page) => {
  if (
    page < 1 ||
    page > totalPages.value ||
    page === currentPage.value
  ) {
    return
  }

  await router.push({
    name: 'places',

    query: createQuery({
      page:
        page > 1
          ? String(page)
          : '',
    }),
  })

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}

const resetAllFilters = async () => {
  searchInput.value = ''

  await router.push({
    name: 'places',
  })
}

watch(
  [
    currentPage,
    totalPages,
  ],
  async () => {
    if (
      totalPages.value > 0 &&
      currentPage.value > totalPages.value
    ) {
      await router.replace({
        name: 'places',

        query: createQuery({
          page:
            totalPages.value > 1
              ? String(totalPages.value)
              : '',
        }),
      })
    }
  },
)

const loadPlaces = async () => {
  isLoading.value = true
  loadErrorMessage.value = ''
  dataErrors.value = []

  try {
    const result =
      await loadAllPlaceCategories()

    places.value = Array.isArray(
      result.places,
    )
      ? result.places
      : []

    dataErrors.value = Array.isArray(
      result.errors,
    )
      ? result.errors
      : []
  } catch (error) {
    console.error(
      '서울 장소 데이터를 불러오지 못했습니다.',
      error,
    )

    places.value = []

    loadErrorMessage.value =
      error instanceof Error
        ? error.message
        : '서울 장소 데이터를 불러오지 못했습니다.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadPlaces)
</script>

<template>
  <DefaultLayout>
    <section class="places-dashboard-page">
      <div class="page-container">
        <header class="places-dashboard-hero">
          <div class="places-dashboard-hero__copy">
            <p class="places-dashboard-hero__eyebrow">
              SEOUL PLACE EXPLORER
            </p>

            <h1>서울 장소 탐색</h1>

            <p>
              한국관광공사 TourAPI 데이터를
              바탕으로 서울의 관광지, 문화시설,
              축제, 여행코스, 레포츠, 숙박,
              쇼핑 장소를 탐색합니다.
            </p>
          </div>

          <div class="places-dashboard-hero__summary">
            <span>연결된 장소</span>

            <strong>
              {{
                places.length.toLocaleString(
                  'ko-KR',
                )
              }}
            </strong>

            <small>
              7개 서울 데이터 분류
            </small>
          </div>
        </header>

        <section class="places-filter-panel">
          <form
            class="places-search-form"
            role="search"
            @submit.prevent="submitSearch"
          >
            <label
              for="places-search-input"
              class="sr-only"
            >
              서울 장소 검색
            </label>

            <div class="places-search-form__field">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                />

                <path
                  d="m20 20-4-4"
                />
              </svg>

              <input
                id="places-search-input"
                v-model="searchInput"
                type="search"
                placeholder="장소명, 주소 또는 분류를 검색하세요."
                autocomplete="off"
              />

              <button
                v-if="searchInput"
                type="button"
                class="places-search-form__clear"
                aria-label="검색어 지우기"
                @click="clearSearch"
              >
                ×
              </button>
            </div>

            <button
              type="submit"
              class="places-search-form__submit"
            >
              검색
            </button>
          </form>

          <div class="places-category-filter">
            <div class="places-filter-heading">
              <div>
                <strong>장소 분류</strong>

                <span>
                  원하는 데이터 분야를 선택하세요.
                </span>
              </div>

              <button
                v-if="hasActiveFilters"
                type="button"
                class="places-filter-reset"
                @click="resetAllFilters"
              >
                필터 초기화
              </button>
            </div>

            <div
              class="places-category-filter__scroll"
              aria-label="장소 카테고리"
            >
              <button
                v-for="category in categoryOptions"
                :key="category.key"
                type="button"
                class="places-category-button"
                :class="{
                  'places-category-button--active':
                    selectedCategory ===
                    category.key,
                }"
                :aria-pressed="
                  selectedCategory ===
                  category.key
                "
                @click="
                  changeCategory(
                    category.key,
                  )
                "
              >
                <span>
                  {{ category.label }}
                </span>

                <small>
                  {{
                    category.count.toLocaleString(
                      'ko-KR',
                    )
                  }}
                </small>
              </button>
            </div>
          </div>
        </section>

        <div
          v-if="dataErrors.length"
          class="places-data-warning"
          role="status"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path
              d="M12 9v4"
            />

            <path
              d="M12 17h.01"
            />

            <path
              d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"
            />
          </svg>

          <div>
            <strong>
              일부 데이터를 불러오지 못했습니다.
            </strong>

            <p>
              정상적으로 읽은 서울 데이터만
              결과에 표시하고 있습니다.
            </p>
          </div>
        </div>

        <section
          v-if="isLoading"
          class="places-loading-section"
          aria-label="장소 데이터를 불러오는 중"
        >
          <div class="places-list-toolbar">
            <div>
              <span class="places-toolbar-skeleton"></span>
              <span class="places-toolbar-skeleton places-toolbar-skeleton--small"></span>
            </div>
          </div>

          <div class="places-dashboard-grid">
            <article
              v-for="index in PAGE_SIZE"
              :key="index"
              class="place-dashboard-skeleton"
            >
              <div class="place-dashboard-skeleton__image"></div>

              <div class="place-dashboard-skeleton__content">
                <span></span>
                <strong></strong>
                <p></p>
                <p></p>
              </div>
            </article>
          </div>
        </section>

        <section
          v-else-if="loadErrorMessage"
          class="places-state-card"
        >
          <div class="places-state-card__icon">
            !
          </div>

          <h2>
            장소 데이터를 불러오지 못했습니다.
          </h2>

          <p>{{ loadErrorMessage }}</p>

          <button
            type="button"
            class="dashboard-primary-link"
            @click="loadPlaces"
          >
            다시 불러오기
          </button>
        </section>

        <template v-else>
          <header class="places-list-toolbar">
            <div class="places-list-toolbar__result">
              <p>
                <strong>
                  {{ selectedCategoryLabel }}
                </strong>

                <span v-if="appliedKeyword">
                  에서 “{{ appliedKeyword }}” 검색
                </span>
              </p>

              <small>
                총
                {{
                  totalResultCount.toLocaleString(
                    'ko-KR',
                  )
                }}개 중
                {{ visibleRangeText }} 표시
              </small>
            </div>

            <div class="places-sort-control">
              <label for="places-sort">
                정렬
              </label>

              <select
                id="places-sort"
                :value="selectedSort"
                @change="changeSort"
              >
                <option
                  v-for="option in SORT_OPTIONS"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </div>
          </header>

          <div
            v-if="visiblePlaces.length"
            class="places-dashboard-grid"
          >
            <PlaceCard
              v-for="place in visiblePlaces"
              :key="`${place.typeKey}-${place.id}`"
              :place="place"
            />
          </div>

          <section
            v-else
            class="places-state-card"
          >
            <div class="places-state-card__icon">
              ⌕
            </div>

            <h2>
              조건에 맞는 장소가 없습니다.
            </h2>

            <p>
              검색어를 줄이거나 다른 장소
              분류를 선택해 보세요.
            </p>

            <button
              type="button"
              class="dashboard-primary-link"
              @click="resetAllFilters"
            >
              전체 장소 보기
            </button>
          </section>

          <PaginationControls
            v-if="totalPages > 1"
            :current-page="currentPage"
            :total-pages="totalPages"
            @change="changePage"
          />
        </template>
      </div>
    </section>
  </DefaultLayout>
</template>