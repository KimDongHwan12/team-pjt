<script setup>
import {
  reactive,
  watch,
} from 'vue'

import {
  BOARD_CATEGORIES,
  BOARD_LIMITS,
} from '../../constants/board'

const props = defineProps({
  mode: {
    type: String,
    default: 'create',
    validator(value) {
      return [
        'create',
        'edit',
      ].includes(value)
    },
  },

  initialValues: {
    type: Object,
    default() {
      return {}
    },
  },

  isSubmitting: {
    type: Boolean,
    default: false,
  },

  serverError: {
    type: String,
    default: '',
  },
})

const emit = defineEmits([
  'submit',
  'cancel',
])

const createEmptyForm = () => ({
  category: 'review',
  title: '',
  content: '',
  password: '',
})

const form = reactive(createEmptyForm())

const errors = reactive({
  category: '',
  title: '',
  content: '',
  password: '',
})

watch(
  () => props.initialValues,
  (initialValues) => {
    Object.assign(
      form,
      createEmptyForm(),
      {
        category:
          initialValues.category ??
          'review',

        title:
          initialValues.title ?? '',

        content:
          initialValues.content ?? '',

        password: '',
      },
    )
  },
  {
    immediate: true,
    deep: true,
  },
)

const clearErrors = () => {
  errors.category = ''
  errors.title = ''
  errors.content = ''
  errors.password = ''
}

const validateForm = () => {
  clearErrors()

  const title = form.title.trim()
  const content = form.content.trim()
  const password = form.password.trim()

  if (!form.category) {
    errors.category =
      '게시글 분류를 선택해 주세요.'
  }

  if (
    title.length <
    BOARD_LIMITS.titleMinLength
  ) {
    errors.title =
      `제목은 ${BOARD_LIMITS.titleMinLength}자 이상 입력해 주세요.`
  }

  if (
    title.length >
    BOARD_LIMITS.titleMaxLength
  ) {
    errors.title =
      `제목은 ${BOARD_LIMITS.titleMaxLength}자 이하로 입력해 주세요.`
  }

  if (
    content.length <
    BOARD_LIMITS.contentMinLength
  ) {
    errors.content =
      `내용은 ${BOARD_LIMITS.contentMinLength}자 이상 입력해 주세요.`
  }

  if (
    content.length >
    BOARD_LIMITS.contentMaxLength
  ) {
    errors.content =
      `내용은 ${BOARD_LIMITS.contentMaxLength}자 이하로 입력해 주세요.`
  }

  if (
    password.length <
    BOARD_LIMITS.passwordMinLength
  ) {
    errors.password =
      `비밀번호는 ${BOARD_LIMITS.passwordMinLength}자 이상 입력해 주세요.`
  }

  if (
    password.length >
    BOARD_LIMITS.passwordMaxLength
  ) {
    errors.password =
      `비밀번호는 ${BOARD_LIMITS.passwordMaxLength}자 이하로 입력해 주세요.`
  }

  return !Object.values(errors).some(Boolean)
}

const handleSubmit = () => {
  if (!validateForm()) {
    return
  }

  emit('submit', {
    category: form.category,
    title: form.title.trim(),
    content: form.content.trim(),
    password: form.password.trim(),
  })
}
</script>

<template>
  <form
    class="board-form"
    @submit.prevent="handleSubmit"
  >
    <div class="board-form__field">
      <label for="board-category">
        게시글 분류
      </label>

      <select
        id="board-category"
        v-model="form.category"
        :aria-invalid="Boolean(errors.category)"
      >
        <option
          v-for="category in BOARD_CATEGORIES"
          :key="category.value"
          :value="category.value"
        >
          {{ category.label }}
        </option>
      </select>

      <p
        v-if="errors.category"
        class="board-form__error"
      >
        {{ errors.category }}
      </p>
    </div>

    <div class="board-form__field">
      <div class="board-form__label-row">
        <label for="board-title">
          제목
        </label>

        <span>
          {{ form.title.length }} /
          {{ BOARD_LIMITS.titleMaxLength }}
        </span>
      </div>

      <input
        id="board-title"
        v-model="form.title"
        type="text"
        :maxlength="
          BOARD_LIMITS.titleMaxLength
        "
        placeholder="게시글 제목을 입력하세요."
        :aria-invalid="Boolean(errors.title)"
      />

      <p
        v-if="errors.title"
        class="board-form__error"
      >
        {{ errors.title }}
      </p>
    </div>

    <div class="board-form__field">
      <div class="board-form__label-row">
        <label for="board-content">
          내용
        </label>

        <span>
          {{ form.content.length }} /
          {{ BOARD_LIMITS.contentMaxLength }}
        </span>
      </div>

      <textarea
        id="board-content"
        v-model="form.content"
        :maxlength="
          BOARD_LIMITS.contentMaxLength
        "
        rows="14"
        placeholder="서울 지역의 장소, 행사, 경험 또는 질문을 작성하세요."
        :aria-invalid="
          Boolean(errors.content)
        "
      />

      <p
        v-if="errors.content"
        class="board-form__error"
      >
        {{ errors.content }}
      </p>
    </div>

    <div class="board-form__field">
      <label for="board-password">
        {{
          mode === 'create'
            ? '수정·삭제 비밀번호'
            : '기존 게시글 비밀번호'
        }}
      </label>

      <input
        id="board-password"
        v-model="form.password"
        type="password"
        :minlength="
          BOARD_LIMITS.passwordMinLength
        "
        :maxlength="
          BOARD_LIMITS.passwordMaxLength
        "
        autocomplete="new-password"
        placeholder="4자 이상 입력하세요."
        :aria-invalid="
          Boolean(errors.password)
        "
      />

      <p class="board-form__help">
        {{
          mode === 'create'
            ? '작성 후 게시글을 수정하거나 삭제할 때 사용합니다.'
            : '게시글 작성 시 등록한 비밀번호를 입력해야 수정됩니다.'
        }}
      </p>

      <p
        v-if="errors.password"
        class="board-form__error"
      >
        {{ errors.password }}
      </p>
    </div>

    <div
      v-if="serverError"
      class="board-form__server-error"
      role="alert"
    >
      {{ serverError }}
    </div>

    <div class="board-form__actions">
      <button
        type="button"
        class="button button--secondary"
        :disabled="isSubmitting"
        @click="emit('cancel')"
      >
        취소
      </button>

      <button
        type="submit"
        class="button button--primary"
        :disabled="isSubmitting"
      >
        {{
          isSubmitting
            ? '저장 중'
            : mode === 'create'
              ? '게시글 등록'
              : '게시글 수정'
        }}
      </button>
    </div>
  </form>
</template>