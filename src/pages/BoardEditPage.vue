<script setup>
import {
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import BoardForm from '../components/board/BoardForm.vue'

import {
  getBoardPostById,
  updateBoardPost,
} from '../services/boardService'

const route = useRoute()
const router = useRouter()

const post = ref(null)
const isLoading = ref(true)
const isSubmitting = ref(false)
const errorMessage = ref('')

const loadPost = () => {
  isLoading.value = true

  post.value = getBoardPostById(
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

const submitEdit = async (formData) => {
  if (!post.value) {
    return
  }

  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const updatedPost =
      updateBoardPost(
        post.value.id,
        formData,
      )

    await router.push({
      name: 'board-detail',

      params: {
        id: updatedPost.id,
      },
    })
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : '게시글을 수정하지 못했습니다.'
  } finally {
    isSubmitting.value = false
  }
}

const cancelEdit = async () => {
  if (!post.value) {
    await router.push({
      name: 'board',
    })

    return
  }

  await router.push({
    name: 'board-detail',

    params: {
      id: post.value.id,
    },
  })
}
</script>

<template>
  <DefaultLayout>
    <section class="board-editor-page">
      <div class="page-container board-editor-page__container">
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

          <span aria-hidden="true">/</span>

          <span>게시글 수정</span>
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

        <template v-else>
          <header class="board-editor-header">
            <p class="eyebrow">
              EDIT POST
            </p>

            <h1>게시글 수정</h1>

            <p>
              게시글 작성 시 등록한 비밀번호가
              일치해야 수정할 수 있습니다.
            </p>
          </header>

          <BoardForm
            mode="edit"
            :initial-values="post"
            :is-submitting="isSubmitting"
            :server-error="errorMessage"
            @submit="submitEdit"
            @cancel="cancelEdit"
          />
        </template>
      </div>
    </section>
  </DefaultLayout>
</template>