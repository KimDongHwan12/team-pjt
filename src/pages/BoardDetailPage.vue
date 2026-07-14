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
import PasswordDialog from '../components/board/PasswordDialog.vue'

import {
  deleteBoardPost,
  increaseBoardPostView,
} from '../services/boardService'

import {
  formatDateTime,
} from '../utils/date'

import {
  getBoardCategoryLabel,
} from '../constants/board'

const route = useRoute()
const router = useRouter()

const post = ref(null)
const isLoading = ref(true)

const isDeleteDialogOpen = ref(false)
const isDeleting = ref(false)
const deleteError = ref('')

const wasUpdated = computed(() => {
  if (!post.value) {
    return false
  }

  return (
    post.value.updatedAt !==
    post.value.createdAt
  )
})

const loadPost = () => {
  isLoading.value = true

  post.value =
    increaseBoardPostView(
      String(route.params.id),
    )

  isLoading.value = false
}

watch(
  () => route.params.id,
  loadPost,
  {
    immediate: true,
  },
)

const openDeleteDialog = () => {
  deleteError.value = ''
  isDeleteDialogOpen.value = true
}

const closeDeleteDialog = () => {
  if (isDeleting.value) {
    return
  }

  isDeleteDialogOpen.value = false
  deleteError.value = ''
}

const confirmDelete = async (password) => {
  if (!post.value) {
    return
  }

  isDeleting.value = true
  deleteError.value = ''

  try {
    deleteBoardPost(
      post.value.id,
      password,
    )

    isDeleteDialogOpen.value = false

    await router.push({
      name: 'board',
    })
  } catch (error) {
    deleteError.value =
      error instanceof Error
        ? error.message
        : '게시글을 삭제하지 못했습니다.'
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <DefaultLayout>
    <section class="board-detail-page">
      <div class="page-container board-detail-page__container">
        <nav
          class="place-breadcrumb"
          aria-label="현재 위치"
        >
          <RouterLink to="/">
            홈
          </RouterLink>

          <span aria-hidden="true">/</span>

          <RouterLink to="/board">
            커뮤니티
          </RouterLink>

          <template v-if="post">
            <span aria-hidden="true">/</span>
            <span>{{ post.title }}</span>
          </template>
        </nav>

        <div
          v-if="isLoading"
          class="place-detail-loading"
        >
          게시글을 불러오는 중입니다.
        </div>

        <div
          v-else-if="!post"
          class="board-empty-state"
        >
          <h1>게시글을 찾을 수 없습니다.</h1>

          <p>
            삭제되었거나 존재하지 않는
            게시글입니다.
          </p>

          <RouterLink
            to="/board"
            class="button button--primary"
          >
            게시판으로 이동
          </RouterLink>
        </div>

        <article
          v-else
          class="board-detail"
        >
          <header class="board-detail__header">
            <span class="board-detail__category">
              {{
                getBoardCategoryLabel(
                  post.category,
                )
              }}
            </span>

            <h1>{{ post.title }}</h1>

            <div class="board-detail__meta">
              <span>
                작성
                {{ formatDateTime(post.createdAt) }}
              </span>

              <span v-if="wasUpdated">
                수정
                {{ formatDateTime(post.updatedAt) }}
              </span>

              <span>
                조회 {{ post.viewCount }}
              </span>
            </div>
          </header>

          <div class="board-detail__content">
            {{ post.content }}
          </div>

          <footer class="board-detail__footer">
            <RouterLink
              to="/board"
              class="button button--secondary"
            >
              목록으로
            </RouterLink>

            <div>
              <RouterLink
                :to="{
                  name: 'board-edit',
                  params: {
                    id: post.id,
                  },
                }"
                class="button button--secondary"
              >
                수정
              </RouterLink>

              <button
                type="button"
                class="board-delete-button"
                @click="openDeleteDialog"
              >
                삭제
              </button>
            </div>
          </footer>
        </article>
      </div>
    </section>

    <PasswordDialog
      :open="isDeleteDialogOpen"
      :is-processing="isDeleting"
      :error-message="deleteError"
      @close="closeDeleteDialog"
      @confirm="confirmDelete"
    />
  </DefaultLayout>
</template>