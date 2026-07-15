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

const loadErrorMessage = ref('')
const submitErrorMessage = ref('')

const verifiedPassword = ref(
  typeof window !== 'undefined'
    ? String(
        window.history.state
          ?.boardPassword ?? '',
      )
    : '',
)

if (
  typeof window !== 'undefined' &&
  window.history.state
    ?.boardPassword
) {
  const nextHistoryState = {
    ...window.history.state,
  }

  delete nextHistoryState.boardPassword

  window.history.replaceState(
    nextHistoryState,
    document.title,
    window.location.href,
  )
}

const postId = computed(() => {
  return String(
    route.params.id ?? '',
  ).trim()
})

const initialValue = computed(() => {
  return {
    category:
      post.value?.category ??
      'review',

    title:
      post.value?.title ??
      '',

    content:
      post.value?.content ??
      '',

    password:
      verifiedPassword.value,
  }
})

const loadPost = () => {
  isLoading.value = true
  loadErrorMessage.value = ''
  submitErrorMessage.value = ''
  post.value = null

  try {
    const loadedPost =
      getBoardPostById(
        postId.value,
      )

    if (!loadedPost) {
      loadErrorMessage.value =
        '수정할 게시글을 찾을 수 없습니다.'

      return
    }

    post.value = loadedPost
  } catch (error) {
    console.error(
      '수정할 게시글을 불러오지 못했습니다.',
      error,
    )

    loadErrorMessage.value =
      error instanceof Error
        ? error.message
        : '수정할 게시글을 불러오지 못했습니다.'
  } finally {
    isLoading.value = false
  }
}

const handleSubmit = async (
  formValue,
) => {
  if (
    isSubmitting.value ||
    !post.value
  ) {
    return
  }

  isSubmitting.value = true
  submitErrorMessage.value = ''

  try {
    const updatedPost =
      updateBoardPost(
        postId.value,
        formValue,
      )

verifiedPassword.value = ''

    await router.push({
      name: 'board-detail',

      params: {
        id: updatedPost.id,
      },
    })
  } catch (error) {
    console.error(
      '게시글을 수정하지 못했습니다.',
      error,
    )

    submitErrorMessage.value =
      error instanceof Error
        ? error.message
        : '게시글을 수정하지 못했습니다.'
  } finally {
    isSubmitting.value = false
  }
}

const handleCancel = async () => {
  await router.push({
    name: 'board-detail',

    params: {
      id: postId.value,
    },
  })
}

watch(
  postId,
  loadPost,
  {
    immediate: true,
  },
)
</script>

<template>
  <DefaultLayout>
    <section class="board-editor-page">
      <div class="page-container">
        <nav
          class="board-editor-breadcrumb"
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
            v-if="post"
            :to="{
              name: 'board-detail',

              params: {
                id: post.id,
              },
            }"
          >
            {{ post.title }}
          </RouterLink>

          <span
            v-if="post"
            aria-hidden="true"
          >
            /
          </span>

          <strong>
            게시글 수정
          </strong>
        </nav>

        <section
          v-if="isLoading"
          class="board-editor-loading"
          aria-label="게시글을 불러오는 중"
        >
          <div></div>

          <span></span>

          <span></span>

          <span></span>
        </section>

        <section
          v-else-if="
            loadErrorMessage ||
            !post
          "
          class="board-editor-state"
        >
          <div class="board-editor-state__icon">
            !
          </div>

          <h1>
            게시글을 불러올 수 없습니다.
          </h1>

          <p>
            {{
              loadErrorMessage ||
              '수정할 게시글이 존재하지 않습니다.'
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
          <header class="board-editor-hero board-editor-hero--edit">
            <div class="board-editor-hero__copy">
              <p>EDIT COMMUNITY RECORD</p>

              <h1>
                작성한 기록을
                <strong>안전하게 수정하기</strong>
              </h1>

              <span>
                기존 내용은 자동으로 입력되며
                작성 당시 비밀번호가 일치해야
                저장할 수 있습니다.
              </span>
            </div>

            <div class="board-editor-hero__edit-summary">
              <span>수정 대상</span>

              <strong>
                {{ post.title }}
              </strong>

              <small>
                게시글 ID:
                {{ post.id }}
              </small>
            </div>
          </header>

          <div class="board-editor-layout">
            <main class="board-editor-main">
              <BoardForm
                :key="post.id"
                mode="edit"
                :initial-value="initialValue"
                :is-submitting="isSubmitting"
                :error-message="
                  submitErrorMessage
                "
                @submit="handleSubmit"
                @cancel="handleCancel"
              />
            </main>

            <aside class="board-editor-guide">
              <div class="board-editor-guide__sticky">
                <header>
                  <p>EDIT GUIDE</p>

                  <h2>수정 전 확인</h2>
                </header>

                <ol>
                  <li>
                    <span>01</span>

                    <div>
                      <strong>
                        비밀번호 확인
                      </strong>

                      <p>
                        작성 시 설정한 비밀번호가
                        일치해야 변경사항이
                        저장됩니다.
                      </p>
                    </div>
                  </li>

                  <li>
                    <span>02</span>

                    <div>
                      <strong>
                        작성일 유지
                      </strong>

                      <p>
                        최초 작성일과 조회수는
                        그대로 유지됩니다.
                      </p>
                    </div>
                  </li>

                  <li>
                    <span>03</span>

                    <div>
                      <strong>
                        수정 상태 표시
                      </strong>

                      <p>
                        수정이 완료되면 게시글에
                        수정된 시각이 반영됩니다.
                      </p>
                    </div>
                  </li>
                </ol>

                <div class="board-editor-guide__storage">
                  <strong>
                    PASSWORD CHECK
                  </strong>

                  <p>
                    비밀번호가 일치하지 않으면
                    원본 게시글은 변경되지
                    않습니다.
                  </p>
                </div>

                <RouterLink
                  :to="{
                    name: 'board-detail',

                    params: {
                      id: post.id,
                    },
                  }"
                >
                  수정하지 않고 돌아가기

                  <span aria-hidden="true">
                    →
                  </span>
                </RouterLink>
              </div>
            </aside>
          </div>
        </template>
      </div>
    </section>
  </DefaultLayout>
</template>