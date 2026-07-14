<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import PaginationControls from '../components/place/PaginationControls.vue'

import {
  BOARD_CATEGORIES,
  BOARD_CHANGED_EVENT,
  BOARD_PAGE_SIZE,
  getBoardCategoryLabel,
} from '../constants/board'

import {
  getBoardPosts,
} from '../services/boardService'

import {
  formatDateTime,
} from '../utils/date'

import {
  normalizeSearchText,
} from '../utils/text'

const route = useRoute()
const router = useRouter()

const posts = ref([])
const searchInput = ref('')

const validCategoryValues = new Set(
  BOARD_CATEGORIES.map(
    (category) => category.value,
  ),
)

const selectedCategory = computed(() => {
  const category = String(
    route.query.category ?? '',
  )

  return validCategoryValues.has(category)
    ? category
    : 'all'
})

const appliedKeyword = computed(() => {
  return String(route.query.q ?? '').trim()
})

const currentPage = computed(() => {
  const page = Number.parseInt(
    route.query.page,
    10,
  )

  return Number.isInteger(page) && page > 0
    ? page
    : 1
})

const loadPosts = () => {
  posts.value = getBoardPosts()
}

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
      value: 'all',
      label: '전체',
      count: posts.value.length,
    },

    ...BOARD_CATEGORIES.map((category) => ({
      ...category,

      count: posts.value.filter(
        (post) =>
          post.category === category.value,
      ).length,
    })),
  ]
})

const filteredPosts = computed(() => {
  const keyword = normalizeSearchText(
    appliedKeyword.value,
  )

  return posts.value.filter((post) => {
    const matchesCategory =
      selectedCategory.value === 'all' ||
      post.category ===
        selectedCategory.value

    if (!matchesCategory) {
      return false
    }

    if (!keyword) {
      return true
    }

    const searchableText =
      normalizeSearchText(
        `${post.title} ${post.content}`,
      )

    return searchableText.includes(keyword)
  })
})

const totalPages = computed(() => {
  return Math.ceil(
    filteredPosts.value.length /
      BOARD_PAGE_SIZE,
  )
})

const visiblePosts = computed(() => {
  const startIndex =
    (currentPage.value - 1) *
    BOARD_PAGE_SIZE

  return filteredPosts.value.slice(
    startIndex,
    startIndex + BOARD_PAGE_SIZE,
  )
})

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
        name: 'board',

        query: {
          ...route.query,

          page:
            totalPages.value > 1
              ? String(totalPages.value)
              : undefined,
        },
      })
    }
  },
)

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

const changeCategory = async (
  categoryValue,
) => {
  await router.push({
    name: 'board',

    query: createQuery({
      category:
        categoryValue === 'all'
          ? ''
          : categoryValue,

      page: '',
    }),
  })
}

const submitSearch = async () => {
  await router.push({
    name: 'board',

    query: createQuery({
      q: searchInput.value.trim(),
      page: '',
    }),
  })
}

const clearSearch = async () => {
  searchInput.value = ''

  await router.push({
    name: 'board',

    query: createQuery({
      q: '',
      page: '',
    }),
  })
}

const changePage = async (page) => {
  await router.push({
    name: 'board',

    query: createQuery({
      page: page > 1
        ? String(page)
        : '',
    }),
  })

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}

const createPostExcerpt = (content) => {
  const normalizedContent = String(
    content ?? '',
  )
    .replace(/\s+/g, ' ')
    .trim()

  if (normalizedContent.length <= 110) {
    return normalizedContent
  }

  return `${normalizedContent.slice(0, 110)}…`
}

const handleStorageChange = (event) => {
  if (
    !event.key ||
    event.key.includes('board-posts')
  ) {
    loadPosts()
  }
}

onMounted(() => {
  loadPosts()

  window.addEventListener(
    'storage',
    handleStorageChange,
  )

  window.addEventListener(
    BOARD_CHANGED_EVENT,
    loadPosts,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    'storage',
    handleStorageChange,
  )

  window.removeEventListener(
    BOARD_CHANGED_EVENT,
    loadPosts,
  )
})
</script>

<template>
  <DefaultLayout>
    <section class="board-page">
      <div class="page-container">
        <header class="board-page__header">
          <div>
            <p class="eyebrow">
              SEOUL COMMUNITY
            </p>

            <h1>서울 지역 커뮤니티</h1>

            <p>
              서울의 장소와 경험을 익명으로
              기록하고 공유합니다.
            </p>
          </div>

          <RouterLink
            to="/board/write"
            class="button button--primary"
          >
            게시글 작성
          </RouterLink>
        </header>

        <aside class="board-storage-notice">
          <strong>브라우저 저장 안내</strong>

          <p>
            게시글은 현재 브라우저의
            localStorage에만 저장됩니다.
            다른 컴퓨터나 다른 브라우저에서는
            확인할 수 없습니다.
          </p>
        </aside>

        <section class="board-filter-panel">
          <div
            class="board-category-filter"
            aria-label="게시글 분류"
          >
            <button
              v-for="category in categoryOptions"
              :key="category.value"
              type="button"
              class="board-category-button"
              :class="{
                'board-category-button--active':
                  selectedCategory ===
                  category.value,
              }"
              :aria-pressed="
                selectedCategory ===
                category.value
              "
              @click="
                changeCategory(category.value)
              "
            >
              <span>{{ category.label }}</span>

              <small>{{ category.count }}</small>
            </button>
          </div>

          <form
            class="board-search-form"
            role="search"
            @submit.prevent="submitSearch"
          >
            <label
              for="board-search"
              class="sr-only"
            >
              게시글 검색
            </label>

            <input
              id="board-search"
              v-model="searchInput"
              type="search"
              placeholder="제목 또는 내용 검색"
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
        </section>

        <div class="board-result-toolbar">
          <p>
            총
            <strong>
              {{
                filteredPosts.length.toLocaleString(
                  'ko-KR',
                )
              }}
            </strong>
            개의 게시글
          </p>

          <p v-if="appliedKeyword">
            “{{ appliedKeyword }}” 검색 결과
          </p>
        </div>

        <div
          v-if="visiblePosts.length"
          class="board-list"
        >
          <article
            v-for="post in visiblePosts"
            :key="post.id"
            class="board-list-item"
          >
            <RouterLink
              :to="{
                name: 'board-detail',
                params: {
                  id: post.id,
                },
              }"
              class="board-list-item__link"
            >
              <div class="board-list-item__category">
                {{
                  getBoardCategoryLabel(
                    post.category,
                  )
                }}
              </div>

              <div class="board-list-item__content">
                <h2>{{ post.title }}</h2>

                <p>
                  {{
                    createPostExcerpt(
                      post.content,
                    )
                  }}
                </p>

                <div class="board-list-item__meta">
                  <span>
                    {{ formatDateTime(post.createdAt) }}
                  </span>

                  <span>
                    조회 {{ post.viewCount }}
                  </span>
                </div>
              </div>

              <span
                class="board-list-item__arrow"
                aria-hidden="true"
              >
                →
              </span>
            </RouterLink>
          </article>
        </div>

        <div
          v-else
          class="board-empty-state"
        >
          <h2>
            {{
              appliedKeyword
                ? '검색 결과가 없습니다.'
                : '아직 등록된 게시글이 없습니다.'
            }}
          </h2>

          <p>
            서울 지역의 장소, 행사 또는
            경험을 첫 번째로 공유해 보세요.
          </p>

          <RouterLink
            to="/board/write"
            class="button button--primary"
          >
            첫 게시글 작성
          </RouterLink>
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