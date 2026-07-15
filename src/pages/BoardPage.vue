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
  BOARD_STORAGE_KEY,
  getBoardCategoryLabel,
} from '../constants/board'

import {
  getBoardPosts,
} from '../services/boardService'

import {
  formatDateTime,
  formatShortDate,
} from '../utils/date'

const route = useRoute()
const router = useRouter()

const posts = ref([])
const searchInput = ref('')

const validCategoryValues = new Set(
  BOARD_CATEGORIES.map((category) => {
    return category.value
  }),
)

const normalizeSearchText = (value) => {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('ko-KR')
    .replace(/\s+/g, ' ')
    .trim()
}

const selectedCategory = computed(() => {
  const category = String(
    route.query.category ?? '',
  ).trim()

  return validCategoryValues.has(category)
    ? category
    : 'all'
})

const appliedKeyword = computed(() => {
  return String(
    route.query.q ?? '',
  ).trim()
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
      value: 'all',
      label: '전체 기록',
      count: posts.value.length,
    },

    ...BOARD_CATEGORIES.map((category) => {
      const count = posts.value.filter(
        (post) => {
          return (
            post.category ===
            category.value
          )
        },
      ).length

      return {
        ...category,
        count,
      }
    }),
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
        [
          post.title,
          post.content,
          getBoardCategoryLabel(
            post.category,
          ),
        ]
          .filter(Boolean)
          .join(' '),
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

const totalViewCount = computed(() => {
  return posts.value.reduce(
    (total, post) => {
      const viewCount = Number(
        post.viewCount,
      )

      return (
        total +
        (Number.isFinite(viewCount)
          ? viewCount
          : 0)
      )
    },
    0,
  )
})

const activeCategoryCount = computed(() => {
  return BOARD_CATEGORIES.filter(
    (category) => {
      return posts.value.some((post) => {
        return (
          post.category ===
          category.value
        )
      })
    },
  ).length
})

const latestPostDate = computed(() => {
  const latestPost = posts.value[0]

  if (!latestPost) {
    return '아직 기록 없음'
  }

  return (
    formatShortDate(
      latestPost.createdAt,
    ) || '날짜 정보 없음'
  )
})

const selectedCategoryLabel = computed(() => {
  if (selectedCategory.value === 'all') {
    return '전체 기록'
  }

  return getBoardCategoryLabel(
    selectedCategory.value,
  )
})

const visibleRangeText = computed(() => {
  if (filteredPosts.value.length === 0) {
    return '0개'
  }

  const start =
    (currentPage.value - 1) *
      BOARD_PAGE_SIZE +
    1

  const end = Math.min(
    start + BOARD_PAGE_SIZE - 1,
    filteredPosts.value.length,
  )

  return `${start.toLocaleString(
    'ko-KR',
  )}–${end.toLocaleString(
    'ko-KR',
  )}개`
})

const hasActiveFilters = computed(() => {
  return (
    selectedCategory.value !== 'all' ||
    Boolean(appliedKeyword.value)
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

const changePage = async (page) => {
  if (
    page < 1 ||
    page > totalPages.value ||
    page === currentPage.value
  ) {
    return
  }

  await router.push({
    name: 'board',

    query: createQuery({
      page:
        page > 1
          ? String(page)
          : '',
    }),
  })

  document
    .querySelector(
      '.board-records-panel',
    )
    ?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
}

const resetFilters = async () => {
  searchInput.value = ''

  await router.push({
    name: 'board',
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

  return `${normalizedContent.slice(
    0,
    110,
  )}…`
}

const getDisplayNumber = (index) => {
  const number =
    (currentPage.value - 1) *
      BOARD_PAGE_SIZE +
    index +
    1

  return String(number).padStart(2, '0')
}

const isUpdatedPost = (post) => {
  if (
    !post.updatedAt ||
    !post.createdAt
  ) {
    return false
  }

  return post.updatedAt !== post.createdAt
}

const refreshPosts = () => {
  posts.value = getBoardPosts()
}

const handleStorageChange = (event) => {
  if (
    event.key &&
    event.key !== BOARD_STORAGE_KEY
  ) {
    return
  }

  refreshPosts()
}

watch(
  [
    currentPage,
    totalPages,
  ],
  async () => {
    if (
      totalPages.value > 0 &&
      currentPage.value >
        totalPages.value
    ) {
      await router.replace({
        name: 'board',

        query: createQuery({
          page:
            totalPages.value > 1
              ? String(
                  totalPages.value,
                )
              : '',
        }),
      })
    }
  },
)

onMounted(() => {
  refreshPosts()

  window.addEventListener(
    BOARD_CHANGED_EVENT,
    refreshPosts,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    BOARD_CHANGED_EVENT,
    refreshPosts,
  )

  window.removeEventListener(
    'storage',
    handleStorageChange,
  )
})
</script>

<template>
  <DefaultLayout>
    <section class="board-dashboard-page">
      <div class="page-container">
        <header class="board-dashboard-hero">
          <div class="board-dashboard-hero__copy">
            <p class="board-dashboard-hero__eyebrow">
              SEOUL LOCAL ARCHIVE
            </p>

            <h1>
              서울의 틈새를 기록하는
              <strong>익명 커뮤니티</strong>
            </h1>

            <p>
              직접 다녀온 장소의 후기,
              지역 정보, 질문과 동행 모집을
              현재 브라우저에 기록합니다.
            </p>

            <div class="board-dashboard-hero__actions">
              <RouterLink
                :to="{
                  name: 'board-write',
                }"
                class="dashboard-primary-link"
              >
                새 기록 작성

                <span aria-hidden="true">
                  →
                </span>
              </RouterLink>

              <a
                href="#board-records"
                class="dashboard-secondary-link"
              >
                기록 둘러보기
              </a>
            </div>
          </div>

          <div class="board-dashboard-hero__summary">
            <article>
              <span>전체 기록</span>

              <strong>
                {{
                  posts.length.toLocaleString(
                    'ko-KR',
                  )
                }}
              </strong>

              <small>현재 브라우저</small>
            </article>

            <article>
              <span>누적 조회</span>

              <strong>
                {{
                  totalViewCount.toLocaleString(
                    'ko-KR',
                  )
                }}
              </strong>

              <small>모든 게시글 합계</small>
            </article>

            <article>
              <span>최근 기록</span>

              <strong>
                {{ latestPostDate }}
              </strong>

              <small>
                {{ activeCategoryCount }}개 분류 사용
              </small>
            </article>
          </div>
        </header>

        <section class="board-filter-panel">
          <form
            class="board-search-form"
            role="search"
            @submit.prevent="submitSearch"
          >
            <label
              for="board-search-input"
              class="sr-only"
            >
              커뮤니티 게시글 검색
            </label>

            <div class="board-search-form__field">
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
                id="board-search-input"
                v-model="searchInput"
                type="search"
                placeholder="제목, 내용 또는 게시글 분류를 검색하세요."
                autocomplete="off"
              />

              <button
                v-if="searchInput"
                type="button"
                class="board-search-form__clear"
                aria-label="검색어 지우기"
                @click="clearSearch"
              >
                ×
              </button>
            </div>

            <button
              type="submit"
              class="board-search-form__submit"
            >
              검색
            </button>
          </form>

          <div class="board-category-filter">
            <div class="board-filter-heading">
              <div>
                <strong>
                  기록 분류
                </strong>

                <span>
                  관심 있는 커뮤니티 기록만
                  골라볼 수 있습니다.
                </span>
              </div>

              <button
                v-if="hasActiveFilters"
                type="button"
                class="board-filter-reset"
                @click="resetFilters"
              >
                필터 초기화
              </button>
            </div>

            <div
              class="board-category-filter__list"
              role="radiogroup"
              aria-label="게시글 분류"
            >
              <button
                v-for="category in categoryOptions"
                :key="category.value"
                type="button"
                role="radio"
                class="board-category-button"
                :class="{
                  'board-category-button--active':
                    selectedCategory ===
                    category.value,
                }"
                :aria-checked="
                  selectedCategory ===
                  category.value
                "
                @click="
                  changeCategory(
                    category.value,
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

        <section
          id="board-records"
          class="board-records-panel"
        >
          <header class="board-records-header">
            <div>
              <p>COMMUNITY RECORDS</p>

              <h2>
                {{ selectedCategoryLabel }}
              </h2>

              <span>
                총
                {{
                  filteredPosts.length.toLocaleString(
                    'ko-KR',
                  )
                }}개 중
                {{ visibleRangeText }} 표시
              </span>
            </div>

            <RouterLink
              :to="{
                name: 'board-write',
              }"
              class="board-write-button"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 20h9"
                />

                <path
                  d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"
                />
              </svg>

              글쓰기
            </RouterLink>
          </header>

          <div
            v-if="visiblePosts.length"
            class="board-record-list"
          >
            <RouterLink
              v-for="(
                post,
                index
              ) in visiblePosts"
              :key="post.id"
              :to="{
                name: 'board-detail',

                params: {
                  id: post.id,
                },
              }"
              class="board-record-card"
            >
              <article>
                <div class="board-record-card__number">
                  {{
                    getDisplayNumber(
                      index,
                    )
                  }}
                </div>

                <div class="board-record-card__content">
                  <div class="board-record-card__badges">
                    <span
                      class="board-record-card__category"
                      :class="
                        `board-record-card__category--${post.category}`
                      "
                    >
                      {{
                        getBoardCategoryLabel(
                          post.category,
                        )
                      }}
                    </span>

                    <span
                      v-if="
                        isUpdatedPost(post)
                      "
                      class="board-record-card__updated"
                    >
                      수정됨
                    </span>
                  </div>

                  <h3>{{ post.title }}</h3>

                  <p>
                    {{
                      createPostExcerpt(
                        post.content,
                      )
                    }}
                  </p>
                </div>

                <dl class="board-record-card__meta">
                  <div>
                    <dt>작성</dt>

                    <dd
                      :title="
                        formatDateTime(
                          post.createdAt,
                        )
                      "
                    >
                      {{
                        formatShortDate(
                          post.createdAt,
                        ) ||
                        '날짜 없음'
                      }}
                    </dd>
                  </div>

                  <div>
                    <dt>조회</dt>

                    <dd>
                      {{
                        Number(
                          post.viewCount || 0,
                        ).toLocaleString(
                          'ko-KR',
                        )
                      }}
                    </dd>
                  </div>

                  <div>
                    <dt>작성자</dt>

                    <dd>익명</dd>
                  </div>
                </dl>

                <span
                  class="board-record-card__arrow"
                  aria-hidden="true"
                >
                  →
                </span>
              </article>
            </RouterLink>
          </div>

          <section
            v-else-if="posts.length"
            class="board-empty-state"
          >
            <div class="board-empty-state__icon">
              ⌕
            </div>

            <h3>
              조건에 맞는 기록이 없습니다.
            </h3>

            <p>
              검색어를 줄이거나 다른 게시글
              분류를 선택해 보세요.
            </p>

            <button
              type="button"
              class="dashboard-primary-link"
              @click="resetFilters"
            >
              전체 기록 보기
            </button>
          </section>

          <section
            v-else
            class="board-empty-state"
          >
            <div class="board-empty-state__icon">
              +
            </div>

            <h3>
              아직 작성된 기록이 없습니다.
            </h3>

            <p>
              서울에서 발견한 장소와 경험을
              첫 번째 익명 기록으로 남겨보세요.
            </p>

            <RouterLink
              :to="{
                name: 'board-write',
              }"
              class="dashboard-primary-link"
            >
              첫 기록 작성
            </RouterLink>
          </section>

          <PaginationControls
            v-if="totalPages > 1"
            :current-page="currentPage"
            :total-pages="totalPages"
            @change="changePage"
          />
        </section>

        <aside class="board-storage-notice">
          <div class="board-storage-notice__icon">
            i
          </div>

          <div>
            <strong>
              이 커뮤니티는 현재 브라우저에
              저장됩니다.
            </strong>

            <p>
              게시글은 서버 계정이나 데이터베이스가
              아니라 localStorage에 저장되므로
              다른 브라우저나 기기에서는 공유되지
              않습니다.
            </p>
          </div>

          <span>
            LOCAL ONLY
          </span>
        </aside>
      </div>
    </section>
  </DefaultLayout>
</template>