<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import {
  BOARD_LIMITS,
} from '../../constants/board'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },

  mode: {
    type: String,
    default: 'edit',

    validator(value) {
      return [
        'edit',
        'delete',
      ].includes(value)
    },
  },

  postTitle: {
    type: String,
    default: '',
  },

  isSubmitting: {
    type: Boolean,
    default: false,
  },

  errorMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits([
  'confirm',
  'close',
])

const dialogPanel = ref(null)
const passwordInput = ref(null)

const password = ref('')
const showPassword = ref(false)
const fieldError = ref('')

let previouslyFocusedElement = null
let previousBodyOverflow = ''

const isDeleteMode = computed(() => {
  return props.mode === 'delete'
})

const dialogTitle = computed(() => {
  return isDeleteMode.value
    ? '게시글 삭제 확인'
    : '게시글 수정 확인'
})

const dialogEyebrow = computed(() => {
  return isDeleteMode.value
    ? 'DELETE RECORD'
    : 'EDIT RECORD'
})

const dialogDescription = computed(() => {
  return isDeleteMode.value
    ? '게시글을 삭제하려면 작성할 때 설정한 비밀번호를 입력해야 합니다.'
    : '게시글 수정 화면으로 이동하려면 작성할 때 설정한 비밀번호를 입력해야 합니다.'
})

const confirmButtonLabel = computed(() => {
  if (props.isSubmitting) {
    return isDeleteMode.value
      ? '삭제 확인 중'
      : '비밀번호 확인 중'
  }

  return isDeleteMode.value
    ? '게시글 삭제'
    : '수정 화면으로 이동'
})

const closeDialog = () => {
  if (props.isSubmitting) {
    return
  }

  emit('close')
}

const validatePassword = () => {
  fieldError.value = ''

  const normalizedPassword =
    password.value.trim()

  if (
    normalizedPassword.length <
    BOARD_LIMITS.passwordMinLength
  ) {
    fieldError.value =
      `비밀번호는 ${BOARD_LIMITS.passwordMinLength}자 이상 입력해 주세요.`

    return false
  }

  if (
    normalizedPassword.length >
    BOARD_LIMITS.passwordMaxLength
  ) {
    fieldError.value =
      `비밀번호는 ${BOARD_LIMITS.passwordMaxLength}자 이하로 입력해 주세요.`

    return false
  }

  return true
}

const submitPassword = () => {
  if (props.isSubmitting) {
    return
  }

  if (!validatePassword()) {
    passwordInput.value?.focus()
    return
  }

  emit(
    'confirm',
    password.value.trim(),
  )
}

const getFocusableElements = () => {
  if (!dialogPanel.value) {
    return []
  }

  return Array.from(
    dialogPanel.value.querySelectorAll(
      [
        'button:not([disabled])',
        'input:not([disabled])',
        'a[href]',
        '[tabindex]:not([tabindex="-1"])',
      ].join(','),
    ),
  )
}

const handleKeydown = (event) => {
  if (!props.open) {
    return
  }

  if (
    event.key === 'Escape' &&
    !props.isSubmitting
  ) {
    event.preventDefault()
    closeDialog()
    return
  }

  if (event.key !== 'Tab') {
    return
  }

  const focusableElements =
    getFocusableElements()

  if (!focusableElements.length) {
    event.preventDefault()
    dialogPanel.value?.focus()
    return
  }

  const firstElement =
    focusableElements[0]

  const lastElement =
    focusableElements[
      focusableElements.length - 1
    ]

  if (
    event.shiftKey &&
    document.activeElement ===
      firstElement
  ) {
    event.preventDefault()
    lastElement.focus()
    return
  }

  if (
    !event.shiftKey &&
    document.activeElement ===
      lastElement
  ) {
    event.preventDefault()
    firstElement.focus()
  }
}

watch(
  () => props.open,

  async (isOpen) => {
    if (isOpen) {
      previouslyFocusedElement =
        document.activeElement

      previousBodyOverflow =
        document.body.style.overflow

      document.body.style.overflow =
        'hidden'

      password.value = ''
      showPassword.value = false
      fieldError.value = ''

      document.addEventListener(
        'keydown',
        handleKeydown,
      )

      await nextTick()

      passwordInput.value?.focus()
      return
    }

    document.body.style.overflow =
      previousBodyOverflow

    document.removeEventListener(
      'keydown',
      handleKeydown,
    )

    password.value = ''
    showPassword.value = false
    fieldError.value = ''

    await nextTick()

    if (
      previouslyFocusedElement instanceof
      HTMLElement
    ) {
      previouslyFocusedElement.focus()
    }

    previouslyFocusedElement = null
  },
)

watch(
  password,
  () => {
    fieldError.value = ''
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow =
    previousBodyOverflow

  document.removeEventListener(
    'keydown',
    handleKeydown,
  )
})
</script>

<template>
  <Teleport to="body">
    <Transition name="board-dialog">
      <div
        v-if="open"
        class="board-password-dialog"
        role="presentation"
        @mousedown.self="closeDialog"
      >
        <section
          ref="dialogPanel"
          class="board-password-dialog__panel"
          :class="{
            'board-password-dialog__panel--delete':
              isDeleteMode,
          }"
          role="dialog"
          aria-modal="true"
          aria-labelledby="board-password-dialog-title"
          aria-describedby="board-password-dialog-description"
          :aria-busy="isSubmitting"
          tabindex="-1"
        >
          <header class="board-password-dialog__header">
            <div
              class="board-password-dialog__icon"
              :class="{
                'board-password-dialog__icon--delete':
                  isDeleteMode,
              }"
              aria-hidden="true"
            >
              <svg
                v-if="isDeleteMode"
                viewBox="0 0 24 24"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M19 6l-1 14H6L5 6" />
                <path d="M10 11v5" />
                <path d="M14 11v5" />
              </svg>

              <svg
                v-else
                viewBox="0 0 24 24"
              >
                <rect
                  x="4"
                  y="10"
                  width="16"
                  height="11"
                  rx="2"
                />

                <path
                  d="M8 10V7a4 4 0 0 1 8 0v3"
                />

                <path d="M12 14v3" />
              </svg>
            </div>

            <div>
              <p>{{ dialogEyebrow }}</p>

              <h2
                id="board-password-dialog-title"
              >
                {{ dialogTitle }}
              </h2>
            </div>

            <button
              type="button"
              class="board-password-dialog__close"
              aria-label="비밀번호 확인 창 닫기"
              :disabled="isSubmitting"
              @click="closeDialog"
            >
              ×
            </button>
          </header>

          <div class="board-password-dialog__body">
            <p
              id="board-password-dialog-description"
              class="board-password-dialog__description"
            >
              {{ dialogDescription }}
            </p>

            <div class="board-password-dialog__target">
              <span>대상 게시글</span>

              <strong>
                {{
                  postTitle ||
                  '제목 정보 없음'
                }}
              </strong>
            </div>

            <div
              v-if="isDeleteMode"
              class="board-password-dialog__warning"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path d="M12 9v4" />
                <path d="M12 17h.01" />

                <path
                  d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"
                />
              </svg>

              <p>
                삭제한 게시글은 현재
                브라우저의 localStorage에서
                제거되며 복구할 수 없습니다.
              </p>
            </div>

            <div
              v-if="errorMessage"
              class="board-password-dialog__error"
              role="alert"
            >
              <strong>
                비밀번호를 확인해 주세요.
              </strong>

              <p>{{ errorMessage }}</p>
            </div>

            <label
              for="board-dialog-password"
              class="board-password-dialog__label"
            >
              게시글 비밀번호
            </label>

            <div
              class="board-password-dialog__field"
              :class="{
                'board-password-dialog__field--error':
                  fieldError ||
                  errorMessage,
              }"
            >
              <input
                id="board-dialog-password"
                ref="passwordInput"
                v-model="password"
                :type="
                  showPassword
                    ? 'text'
                    : 'password'
                "
                :maxlength="
                  BOARD_LIMITS.passwordMaxLength
                "
                autocomplete="current-password"
                placeholder="작성 시 사용한 비밀번호"
                :disabled="isSubmitting"
                @keydown.enter.prevent="
                  submitPassword
                "
              />

              <button
                type="button"
                :aria-label="
                  showPassword
                    ? '비밀번호 숨기기'
                    : '비밀번호 표시하기'
                "
                :aria-pressed="showPassword"
                :disabled="isSubmitting"
                @click="
                  showPassword =
                    !showPassword
                "
              >
                {{
                  showPassword
                    ? '숨기기'
                    : '보기'
                }}
              </button>
            </div>

            <p
              v-if="fieldError"
              class="board-password-dialog__field-error"
            >
              {{ fieldError }}
            </p>

            <p class="board-password-dialog__security">
              이 비밀번호는 현재
              브라우저의 게시글 확인에만
              사용합니다.
            </p>
          </div>

          <footer class="board-password-dialog__footer">
            <button
              type="button"
              class="board-password-dialog__cancel"
              :disabled="isSubmitting"
              @click="closeDialog"
            >
              취소
            </button>

            <button
              type="button"
              class="board-password-dialog__confirm"
              :class="{
                'board-password-dialog__confirm--delete':
                  isDeleteMode,
              }"
              :disabled="isSubmitting"
              @click="submitPassword"
            >
              <span>
                {{ confirmButtonLabel }}
              </span>

              <span aria-hidden="true">
                →
              </span>
            </button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>