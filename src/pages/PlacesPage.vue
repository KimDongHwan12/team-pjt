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
import PlaceCard from '../components/place/PlaceCard.vue'
import PaginationControls from '../components/place/PaginationControls.vue'

import {
  SEOUL_DATA_FILES,
  SEOUL_TOTAL_PLACE_COUNT,
} from '../constants/dataFiles'

import {
  loadAllPlaceCategories,
  loadPlaceCategory,
} from '../services/seoulDataService'

import { normalizeSearchText } from '../utils/text'

const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()

const places = ref([])
const searchInput = ref('')
const isLoading = ref(false)
const loadError = ref('')
const partialErrors = ref([])

let latestRequestId = 0

const validCategoryKeys = new Set(
  SEOUL_DATA_FILES.map((source) => source.key),
)

const selectedCategory = computed(() => {
  const category = String(route.query.category ?? '')

  return validCategoryKeys.has(category)
    ? category
    : 'all'
})

const appliedKeyword = computed(() => {
  return String(route.query.q ?? '').trim()
})

const currentPage = computed(() => {
  const page = Number.parseInt(route.query.page, 10)

  return Number.isInteger(page) && page > 0 ? page : 1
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
      total: SEOUL_TOTAL_PLACE_COUNT,
    },
    ...SEOUL_DATA_FILES.map((source) => ({
      key: source.key,
      label: source.shortLabel,
      total: source.total,
    })),
  ]
})

const filteredPlaces = computed(() => {
  const keyword = normalizeSearchText(appliedKeyword.value)

  if (!keyword) {
    return places.value
  }

  return places.value.filter((place) => {
    return place.searchText.includes(keyword)
  })
})

const totalPages = computed(() => {
  return Math.ceil(
    filteredPlaces.value.length / PAGE_SIZE,
  )
})

const visiblePlaces = computed(() => {
  const startIndex =
    (currentPage.value - 1) * PAGE_SIZE

  return filteredPlaces.value.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  )
})

const selectedCategoryLabel = computed(() => {
  if (selectedCategory.value === 'all') {
    return '전체'
  }

  return (
    SEOUL_DATA_FILES.find(
      (source) =>
        source.key === selectedCategory.value,
    )?.label ?? '전체'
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
      value === null ||
      value === undefined
    ) {
      delete nextQuery[key]
    }
  })

  return nextQuery
}

const updateQuery = async (patch) => {
  await router.push({
    name: 'places',
    query: createQuery(patch),
  })
}

const loadPlaces = async () => {
  const requestId = ++latestRequestId

  isLoading.value = true
  loadError.value = ''
  partialErrors.value = []

  try {
    if (selectedCategory.value === 'all') {
      const result = await loadAllPlaceCategories()

      if (requestId !== latestRequestId) {
        return
      }

      places.value = result.places
      partialErrors.value = result.errors

      if (
        result.places.length === 0 &&
        result.errors.length > 0
      ) {
        loadError.value =
          '서울 장소 데이터를 불러오지 못했습니다.'
      }

      return
    }

    const category = await loadPlaceCategory(
      selectedCategory.value,
    )

    if (requestId !== latestRequestId) {
      return
    }

    places.value = category.items
  } catch (error) {
    if (requestId !== latestRequestId) {
      return
    }

    places.value = []

    loadError.value =
      error instanceof Error
        ? error.message
        : '장소 데이터를 불러오지 못했습니다.'
  } finally {
    if (requestId === latestRequestId) {
      isLoading.value = false
    }
  }
}

watch(
  selectedCategory,
  async () => {
    await loadPlaces()
  },
  {
    immediate: true,
  },
)

watch(
  [filteredPlaces, totalPages],
  async () => {
    if (
      totalPages.value > 0 &&
      currentPage.value > totalPages.value
    ) {
      await router.replace({
        name: 'places',
        query: createQuery({
          page: String(totalPages.value),
        }),
      })
    }
  },
)

const changeCategory = async (categoryKey) => {
  await updateQuery({
    category:
      categoryKey === 'all'
        ? ''
        : categoryKey,

    page: '',
  })
}

const submitSearch = async () => {
  await updateQuery({
    q: searchInput.value.trim(),
    page: '',
  })
}

const clearSearch = async () => {
  searchInput.value = ''

  await updateQuery({
    q: '',
    page: '',
  })
}

const changePage = async (page) => {
  await updateQuery({
    page: page <= 1 ? '' : String(page),
  })

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}
</script>

<template>
  <DefaultLayout>
    <section class="places-page">
      <div class="page-container">
        <header class="places-page__header">
          <p class="eyebrow">EXPLORE SEOUL</p>

          <h1>서울 장소 탐색</h1>

          <p>
            <code>public/data/seoul</code>에 저장된
            서울 관광 JSON 전체 데이터를 검색합니다.
          </p>
        </header>

        <section class="place-filter-panel">
          <form
            class="place-search-form"
            role="search"
            @submit.prevent="submitSearch"
          >
            <label
              for="place-search-input"
              class="sr-only"
            >
              장소 검색
            </label>

            <input
              id="place-search-input"
              v-model="searchInput"
              type="search"
              placeholder="장소명, 주소, 분류 검색"
              autocomplete="off"
            />

            <button
              type="submit"
              class="button button--primary"
            >
              검색
            </button>

            <button
              v-if="appliedKeyword"
              type="button"
              class="button button--secondary"
              @click="clearSearch"
            >
              초기화
            </button>
          </form>

          <div
            class="place-category-filter"
            aria-label="장소 분류"
          >
            <button
              v-for="category in categoryOptions"
              :key="category.key"
              type="button"
              class="place-category-chip"
              :class="{
                'place-category-chip--active':
                  category.key === selectedCategory,
              }"
              :aria-pressed="
                category.key === selectedCategory
              "
              @click="changeCategory(category.key)"
            >
              <span>{{ category.label }}</span>

              <small>
                {{ category.total.toLocaleString('ko-KR') }}
              </small>
            </button>
          </div>
        </section>

        <div class="place-result-toolbar">
          <p>
            <strong>{{ selectedCategoryLabel }}</strong>

            <span v-if="appliedKeyword">
              · “{{ appliedKeyword }}” 검색 결과
            </span>
          </p>

          <p>
            총
            <strong>
              {{
                filteredPlaces.length.toLocaleString(
                  'ko-KR',
                )
              }}
            </strong>
            건
          </p>
        </div>

        <div
          v-if="partialErrors.length"
          class="place-warning"
          role="status"
        >
          일부 데이터 파일을 불러오지 못했습니다.

          <ul>
            <li
              v-for="error in partialErrors"
              :key="error.key"
            >
              {{ error.label }}: {{ error.message }}
            </li>
          </ul>
        </div>

        <div
          v-if="isLoading"
          class="place-loading"
          aria-live="polite"
        >
          <div
            v-for="index in 6"
            :key="index"
            class="place-card-skeleton"
          >
            <div class="place-card-skeleton__image" />
            <div class="place-card-skeleton__line" />
            <div class="place-card-skeleton__line place-card-skeleton__line--short" />
          </div>
        </div>

        <div
          v-else-if="loadError"
          class="place-empty-state"
          role="alert"
        >
          <h2>데이터를 불러오지 못했습니다.</h2>
          <p>{{ loadError }}</p>

          <button
            type="button"
            class="button button--primary"
            @click="loadPlaces"
          >
            다시 시도
          </button>
        </div>

        <div
          v-else-if="visiblePlaces.length"
          class="place-grid"
        >
          <PlaceCard
            v-for="place in visiblePlaces"
            :key="`${place.typeKey}-${place.id}`"
            :place="place"
          />
        </div>

        <div
          v-else
          class="place-empty-state"
        >
          <h2>검색 결과가 없습니다.</h2>

          <p>
            다른 검색어나 분류를 선택해 보세요.
          </p>

          <button
            type="button"
            class="button button--secondary"
            @click="clearSearch"
          >
            검색 초기화
          </button>
        </div>

        <PaginationControls
          :current-page="currentPage"
          :total-pages="totalPages"
          @change="changePage"
        />
      </div>
    </section>
  </DefaultLayout>
</template>