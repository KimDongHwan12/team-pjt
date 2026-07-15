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
import PasswordDialog from '../components/board/PasswordDialog.vue'

import {
  BOARD_STORAGE_KEY,
  getBoardCategoryLabel,
} from '../constants/board'

import {
  deleteBoardPost,
  getBoardPostById,
  getBoardPosts,
  increaseBoardPostView,
  verifyBoardPostPassword,
} from '../services/boardService'

import {
  formatDateTime,
} from '../utils/date'

const RELATED_POST_LIMIT = 3

const route = useRoute()
const router = useRouter()

const post = ref(null)
const allPosts = ref([])

const isLoading = ref(true)
const loadErrorMessage = ref('')

const dialogMode = ref('')
const dialogErrorMessage = ref('')
const isDialogSubmitting = ref(false)

const viewedPostId = ref('')

const postId = computed(() => {
  return String(
    route.params.id ?? '',
  ).trim()
})

const isUpdated = computed(() => {
  if (
    !post.value?.createdAt ||
    !post.value?.updatedAt
  ) {
    return false
  }

  return (
    post.value.createdAt !==
    post.value.updatedAt
  )
})

const categoryLabel = computed(() => {
  return getBoardCategoryLabel(
    post.value?.category,
  )
})

const contentLength = computed(() => {
  return String(
    post.value?.content ?? '',
  ).length
})

const relatedPosts = computed(() => {
  if (!post.value) {
    return []
  }

  return allPosts.value
    .filter((candidate) => {
      return (
        candidate.id !==
          post.value.id &&
        candidate.category ===
          post.value.category
      )
    })
    .slice(0, RELATED_POST_LIMIT)
})

const currentPostIndex = computed(() => {
  if (!post.value) {
    return -1
  }

  return allPosts.value.findIndex(
    (candidate) => {
      return (
        candidate.id ===
        post.value.id
      )
    },
  )
})

const newerPost = computed(() => {
  if (currentPostIndex.value <= 0) {
    return null
  }

  return (
    allPosts.value[
      currentPostIndex.value - 1
    ] ?? null
  )
})

const olderPost = computed(() => {
  if (currentPostIndex.value < 0) {
    return null
  }

  return (
    allPosts.value[
      currentPostIndex.value + 1
    ] ?? null
  )
})

const loadPost = ({
  increaseView = true,
} = {}) => {
  isLoading.value = true
  loadErrorMessage.value = ''
  post.value = null

  try {
    let loadedPost = null

    const shouldIncreaseView =
      increaseView &&
      viewedPostId.value !==
        postId.value

    if (shouldIncreaseView) {
      loadedPost =
        increaseBoardPostView(
          postId.value,
        )

      viewedPostId.value =
        postId.value
    } else {
      loadedPost =
        getBoardPostById(
          postId.value,
        )
    }

    if (!loadedPost) {
      loadErrorMessage.value =
        '요청한 게시글을 찾을 수 없습니다.'

      allPosts.value =
        getBoardPosts()

      return
    }

    post.value = loadedPost
    allPosts.value = getBoardPosts()
  } catch (error) {
    console.error(
      '게시글 상세 정보를 불러오지 못했습니다.',
      error,
    )

    loadErrorMessage.value =
      error instanceof Error
        ? error.message
        : '게시글 상세 정보를 불러오지 못했습니다.'
  } finally {
    isLoading.value = false
  }
}

const openEditDialog = () => {
  dialogErrorMessage.value = ''
  dialogMode.value = 'edit'
}

const openDeleteDialog = () => {
  dialogErrorMessage.value = ''
  dialogMode.value = 'delete'
}

const closePasswordDialog = () => {
  if (isDialogSubmitting.value) {
    return
  }

  dialogMode.value = ''
  dialogErrorMessage.value = ''
}

const handlePasswordConfirm = async (
  password,
) => {
  if (
    !post.value ||
    isDialogSubmitting.value
  ) {
    return
  }

  isDialogSubmitting.value = true
  dialogErrorMessage.value = ''

  try {
    if (
      dialogMode.value === 'edit'
    ) {
      verifyBoardPostPassword(
        post.value.id,
        password,
      )

      const targetPostId =
        post.value.id

      dialogMode.value = ''

      await router.push({
        name: 'board-edit',

        params: {
          id: targetPostId,
        },

        state: {
          boardPassword: password,
        },
      })

      return
    }

    if (
      dialogMode.value === 'delete'
    ) {
      deleteBoardPost(
        post.value.id,
        password,
      )

      dialogMode.value = ''

      await router.push({
        name: 'board',
      })
    }
  } catch (error) {
    console.error(
      '게시글 비밀번호 확인에 실패했습니다.',
      error,
    )

    dialogErrorMessage.value =
      error instanceof Error
        ? error.message
        : '게시글 비밀번호를 확인하지 못했습니다.'
  } finally {
    isDialogSubmitting.value = false
  }
}

const createPostExcerpt = (content) => {
  const normalizedContent = String(
    content ?? '',
  )
    .replace(/\s+/g, ' ')
    .trim()

  if (normalizedContent.length <= 85) {
    return normalizedContent
  }

  return `${normalizedContent.slice(
    0,
    85,
  )}…`
}

const handleStorageChange = (event) => {
  if (
    event.key &&
    event.key !== BOARD_STORAGE_KEY
  ) {
    return
  }

  loadPost({
    increaseView: false,
  })
}

watch(
  postId,
  () => {
    viewedPostId.value = ''

    loadPost({
      increaseView: true,
    })
  },
  {
    immediate: true,
  },
)

window.addEventListener(
  'storage',
  handleStorageChange,
)

onMounted(() => {
  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    'storage',
    handleStorageChange,
  )
})
</script>

<template>
  <DefaultLayout>
    <section class="board-detail-page">
      <div class="page-container">
        <section
          v-if="isLoading"
          class="board-detail-loading"
          aria-label="게시글을 불러오는 중"
        >
          <span></span>
          <strong></strong>
          <p></p>
          <p></p>
          <div></div>
        </section>

        <section
          v-else-if="
            loadErrorMessage ||
            !post
          "
          class="board-detail-state"
        >
          <div class="board-detail-state__icon">
            !
          </div>

          <h1>
            게시글을 찾을 수 없습니다.
          </h1>

          <p>
            {{
              loadErrorMessage ||
              '요청한 게시글이 존재하지 않습니다.'
            }}
          </p>

          <RouterLink
            :to="{
              name: 'board',
            }"
            class="dashboard-primary-link"
          >
            커뮤니티 목록으로 이동
          </RouterLink>
        </section>

        <template v-else>
          <nav
            class="board-detail-breadcrumb"
            aria-label="현재 위치"
          >
            <RouterLink to="/">
              홈
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <RouterLink
              :to="{
                name: 'board',
              }"
            >
              커뮤니티
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <RouterLink
              :to="{
                name: 'board',

                query: {
                  category:
                    post.category,
                },
              }"
            >
              {{ categoryLabel }}
            </RouterLink>

            <span aria-hidden="true">
              /
            </span>

            <strong>
              {{ post.title }}
            </strong>
          </nav>

          <article class="board-detail-article">
            <header class="board-detail-article__header">
              <div class="board-detail-article__badges">
                <RouterLink
                  :to="{
                    name: 'board',

                    query: {
                      category:
                        post.category,
                    },
                  }"
                  class="board-detail-category"
                  :class="
                    `board-detail-category--${post.category}`
                  "
                >
                  {{ categoryLabel }}
                </RouterLink>

                <span
                  v-if="isUpdated"
                  class="board-detail-updated"
                >
                  수정된 기록
                </span>

                <span class="board-detail-local">
                  LOCAL ONLY
                </span>
              </div>

              <p class="board-detail-article__eyebrow">
                COMMUNITY RECORD
              </p>

              <h1>{{ post.title }}</h1>

              <dl class="board-detail-meta">
                <div>
                  <dt>작성자</dt>
                  <dd>익명</dd>
                </div>

                <div>
                  <dt>작성일</dt>

                  <dd>
                    {{
                      formatDateTime(
                        post.createdAt,
                      )
                    }}
                  </dd>
                </div>

                <div v-if="isUpdated">
                  <dt>수정일</dt>

                  <dd>
                    {{
                      formatDateTime(
                        post.updatedAt,
                      )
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
              </dl>

              <div class="board-detail-article__actions">
                <button
                  type="button"
                  class="board-detail-edit-button"
                  @click="openEditDialog"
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

                  수정
                </button>

                <button
                  type="button"
                  class="board-detail-delete-button"
                  @click="openDeleteDialog"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                  </svg>

                  삭제
                </button>
              </div>
            </header>

            <div class="board-detail-content-grid">
              <main class="board-detail-content-card">
                <header>
                  <div>
                    <p>RECORD CONTENT</p>

                    <h2>기록 내용</h2>
                  </div>

                  <span>
                    {{
                      contentLength.toLocaleString(
                        'ko-KR',
                      )
                    }}자
                  </span>
                </header>

                <div class="board-detail-content">
                  {{ post.content }}
                </div>

                <footer class="board-detail-content__footer">
                  <div>
                    <strong>
                      이 기록은 익명으로
                      작성되었습니다.
                    </strong>

                    <p>
                      게시글의 내용은 공공 관광
                      데이터가 아닌 작성자의
                      브라우저 기록입니다.
                    </p>
                  </div>

                  <span>
                    RECORD ID · {{ post.id }}
                  </span>
                </footer>
              </main>

              <aside class="board-detail-side-column">
                <section class="board-detail-info-card">
                  <header>
                    <p>RECORD INFO</p>

                    <h2>기록 정보</h2>
                  </header>

                  <dl>
                    <div>
                      <dt>분류</dt>
                      <dd>{{ categoryLabel }}</dd>
                    </div>

                    <div>
                      <dt>저장 위치</dt>
                      <dd>현재 브라우저</dd>
                    </div>

                    <div>
                      <dt>공유 상태</dt>
                      <dd>기기 간 공유 안 됨</dd>
                    </div>

                    <div>
                      <dt>수정·삭제</dt>
                      <dd>비밀번호 필요</dd>
                    </div>
                  </dl>
                </section>

                <section class="board-detail-security-card">
                  <div class="board-detail-security-card__icon">
                    i
                  </div>

                  <div>
                    <strong>
                      localStorage 안내
                    </strong>

                    <p>
                      브라우저 데이터를 삭제하면
                      이 게시글도 사라질 수
                      있습니다.
                    </p>
                  </div>
                </section>

                <RouterLink
                  :to="{
                    name: 'board-write',
                  }"
                  class="board-detail-write-link"
                >
                  <span>
                    새로운 기록 작성
                  </span>

                  <span aria-hidden="true">
                    →
                  </span>
                </RouterLink>
              </aside>
            </div>
          </article>

          <section
            v-if="relatedPosts.length"
            class="board-detail-related"
          >
            <header class="board-detail-related__header">
              <div>
                <p>RELATED RECORDS</p>

                <h2>
                  같은 분류의 다른 기록
                </h2>

                <span>
                  {{ categoryLabel }} 분류에서
                  최근 작성된 기록입니다.
                </span>
              </div>

              <RouterLink
                :to="{
                  name: 'board',

                  query: {
                    category:
                      post.category,
                  },
                }"
              >
                전체 {{ categoryLabel }} 보기

                <span aria-hidden="true">
                  →
                </span>
              </RouterLink>
            </header>

            <div class="board-detail-related__grid">
              <RouterLink
                v-for="relatedPost in relatedPosts"
                :key="relatedPost.id"
                :to="{
                  name: 'board-detail',

                  params: {
                    id: relatedPost.id,
                  },
                }"
                class="board-detail-related-card"
              >
                <span>
                  {{
                    getBoardCategoryLabel(
                      relatedPost.category,
                    )
                  }}
                </span>

                <h3>
                  {{ relatedPost.title }}
                </h3>

                <p>
                  {{
                    createPostExcerpt(
                      relatedPost.content,
                    )
                  }}
                </p>

                <footer>
                  <small>
                    {{
                      formatDateTime(
                        relatedPost.createdAt,
                      )
                    }}
                  </small>

                  <strong aria-hidden="true">
                    →
                  </strong>
                </footer>
              </RouterLink>
            </div>
          </section>

          <nav
            class="board-detail-record-navigation"
            aria-label="이전 및 다음 게시글"
          >
            <RouterLink
              v-if="newerPost"
              :to="{
                name: 'board-detail',

                params: {
                  id: newerPost.id,
                },
              }"
            >
              <span>← 최신 기록</span>

              <strong>
                {{ newerPost.title }}
              </strong>
            </RouterLink>

            <span
              v-else
              class="board-detail-record-navigation__empty"
            >
              더 최신 기록이 없습니다.
            </span>

            <RouterLink
              v-if="olderPost"
              :to="{
                name: 'board-detail',

                params: {
                  id: olderPost.id,
                },
              }"
            >
              <span>이전 기록 →</span>

              <strong>
                {{ olderPost.title }}
              </strong>
            </RouterLink>

            <span
              v-else
              class="board-detail-record-navigation__empty"
            >
              더 이전 기록이 없습니다.
            </span>
          </nav>

          <div class="board-detail-bottom-actions">
            <RouterLink
              :to="{
                name: 'board',
              }"
              class="dashboard-secondary-link"
            >
              커뮤니티 목록
            </RouterLink>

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
          </div>
        </template>
      </div>

      <PasswordDialog
        :open="Boolean(dialogMode)"
        :mode="
          dialogMode || 'edit'
        "
        :post-title="
          post?.title || ''
        "
        :is-submitting="
          isDialogSubmitting
        "
        :error-message="
          dialogErrorMessage
        "
        @confirm="
          handlePasswordConfirm
        "
        @close="
          closePasswordDialog
        "
      />
    </section>
  </DefaultLayout>
</template>