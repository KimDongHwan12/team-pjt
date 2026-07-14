<script setup>
import {
  ref,
} from 'vue'

import {
  useRouter,
} from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import BoardForm from '../components/board/BoardForm.vue'

import {
  createBoardPost,
} from '../services/boardService'

const router = useRouter()

const isSubmitting = ref(false)
const errorMessage = ref('')

const submitPost = async (formData) => {
  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const createdPost =
      createBoardPost(formData)

    await router.push({
      name: 'board-detail',

      params: {
        id: createdPost.id,
      },
    })
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : '게시글을 등록하지 못했습니다.'
  } finally {
    isSubmitting.value = false
  }
}

const cancelWrite = async () => {
  await router.push({
    name: 'board',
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

          <span>게시글 작성</span>
        </nav>

        <header class="board-editor-header">
          <p class="eyebrow">
            WRITE A POST
          </p>

          <h1>지역 경험을 공유하세요.</h1>

          <p>
            서울의 장소, 행사, 방문 후기 또는
            궁금한 점을 익명으로 작성할 수 있습니다.
          </p>
        </header>

        <aside class="board-password-notice">
          <strong>
            비밀번호를 기억해 주세요.
          </strong>

          <p>
            별도의 회원 계정이 없으므로 게시글
            수정과 삭제 시 작성 비밀번호가
            반드시 필요합니다. 비밀번호를
            복구하는 기능은 제공되지 않습니다.
          </p>
        </aside>

        <BoardForm
          mode="create"
          :is-submitting="isSubmitting"
          :server-error="errorMessage"
          @submit="submitPost"
          @cancel="cancelWrite"
        />
      </div>
    </section>
  </DefaultLayout>
</template>