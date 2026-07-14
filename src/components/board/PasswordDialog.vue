<script setup>
import {
  nextTick,
  ref,
  watch,
} from 'vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },

  isProcessing: {
    type: Boolean,
    default: false,
  },

  errorMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits([
  'close',
  'confirm',
])

const password = ref('')
const passwordInput = ref(null)

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) {
      password.value = ''
      return
    }

    await nextTick()

    passwordInput.value?.focus()
  },
)

const closeDialog = () => {
  if (props.isProcessing) {
    return
  }

  emit('close')
}

const submitPassword = () => {
  const normalizedPassword =
    password.value.trim()

  if (!normalizedPassword) {
    return
  }

  emit('confirm', normalizedPassword)
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="password-dialog"
      role="presentation"
      @click.self="closeDialog"
    >
      <section
        class="password-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
      >
        <p class="eyebrow">
          DELETE POST
        </p>

        <h2 id="delete-dialog-title">
          게시글을 삭제할까요?
        </h2>

        <p>
          작성할 때 등록한 비밀번호를
          입력해야 삭제할 수 있습니다.
        </p>

        <form
          @submit.prevent="submitPassword"
        >
          <label for="delete-password">
            게시글 비밀번호
          </label>

          <input
            id="delete-password"
            ref="passwordInput"
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="비밀번호 입력"
          />

          <p
            v-if="errorMessage"
            class="password-dialog__error"
            role="alert"
          >
            {{ errorMessage }}
          </p>

          <div class="password-dialog__actions">
            <button
              type="button"
              class="button button--secondary"
              :disabled="isProcessing"
              @click="closeDialog"
            >
              취소
            </button>

            <button
              type="submit"
              class="button password-dialog__delete"
              :disabled="
                isProcessing ||
                !password.trim()
              "
            >
              {{
                isProcessing
                  ? '삭제 중'
                  : '삭제하기'
              }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </Teleport>
</template>