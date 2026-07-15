<script setup>
import {
  computed,
  nextTick,
  reactive,
  ref,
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

  initialValue: {
    type: Object,

    default: () => ({
      category: 'review',
      title: '',
      content: '',
      password: '',
    }),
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
  'submit',
  'cancel',
])

const form = reactive({
  category:
    BOARD_CATEGORIES[0]?.value ??
    'review',

  title: '',
  content: '',
  password: '',
})

const fieldErrors = reactive({
  category: '',
  title: '',
  content: '',
  password: '',
})

const showPassword = ref(false)

const categoryValues = new Set(
  BOARD_CATEGORIES.map((category) => {
    return category.value
  }),
)

watch(
  () => props.initialValue,

  (initialValue) => {
    const category = String(
      initialValue?.category ?? '',
    ).trim()

    form.category =
      categoryValues.has(category)
        ? category
        : BOARD_CATEGORIES[0]?.value ??
          'review'

    form.title = String(
      initialValue?.title ?? '',
    )

    form.content = String(
      initialValue?.content ?? '',
    )

    form.password = String(
      initialValue?.password ?? '',
    )

    Object.keys(fieldErrors).forEach(
      (key) => {
        fieldErrors[key] = ''
      },
    )
  },

  {
    immediate: true,
    deep: true,
  },
)

const isEditMode = computed(() => {
  return props.mode === 'edit'
})

const formHeading = computed(() => {
  return isEditMode.value
    ? '기록 내용 수정'
    : '새로운 기록 작성'
})

const formDescription = computed(() => {
  return isEditMode.value
    ? '작성할 때 설정한 비밀번호를 입력하면 기록을 수정할 수 있습니다.'
    : '서울에서 발견한 장소와 경험을 익명으로 남겨보세요.'
})

const submitButtonLabel = computed(() => {
  if (props.isSubmitting) {
    return isEditMode.value
      ? '수정 내용을 저장하는 중'
      : '새 기록을 저장하는 중'
  }

  return isEditMode.value
    ? '수정 내용 저장'
    : '기록 등록'
})

const titleLength = computed(() => {
  return form.title.length
})

const contentLength = computed(() => {
  return form.content.length
})

const passwordLength = computed(() => {
  return form.password.length
})

const clearFieldError = (fieldName) => {
  fieldErrors[fieldName] = ''
}

const focusFirstInvalidField = async () => {
  const fieldOrder = [
    'category',
    'title',
    'content',
    'password',
  ]

  const invalidField = fieldOrder.find(
    (fieldName) => {
      return Boolean(
        fieldErrors[fieldName],
      )
    },
  )

  if (!invalidField) {
    return
  }

  await nextTick()

  const element = document.querySelector(
    `[data-board-field="${invalidField}"]`,
  )

  element?.focus()
}

const validateForm = () => {
  Object.keys(fieldErrors).forEach(
    (key) => {
      fieldErrors[key] = ''
    },
  )

  const normalizedTitle =
    form.title.trim()

  const normalizedContent =
    form.content.trim()

  const normalizedPassword =
    form.password.trim()

  if (
    !categoryValues.has(form.category)
  ) {
    fieldErrors.category =
      '게시글 분류를 선택해 주세요.'
  }

  if (
    normalizedTitle.length <
    BOARD_LIMITS.titleMinLength
  ) {
    fieldErrors.title =
      `제목은 ${BOARD_LIMITS.titleMinLength}자 이상 입력해 주세요.`
  } else if (
    normalizedTitle.length >
    BOARD_LIMITS.titleMaxLength
  ) {
    fieldErrors.title =
      `제목은 ${BOARD_LIMITS.titleMaxLength}자 이하로 입력해 주세요.`
  }

  if (
    normalizedContent.length <
    BOARD_LIMITS.contentMinLength
  ) {
    fieldErrors.content =
      `내용은 ${BOARD_LIMITS.contentMinLength}자 이상 입력해 주세요.`
  } else if (
    normalizedContent.length >
    BOARD_LIMITS.contentMaxLength
  ) {
    fieldErrors.content =
      `내용은 ${BOARD_LIMITS.contentMaxLength}자 이하로 입력해 주세요.`
  }

  if (
    normalizedPassword.length <
    BOARD_LIMITS.passwordMinLength
  ) {
    fieldErrors.password =
      `비밀번호는 ${BOARD_LIMITS.passwordMinLength}자 이상 입력해 주세요.`
  } else if (
    normalizedPassword.length >
    BOARD_LIMITS.passwordMaxLength
  ) {
    fieldErrors.password =
      `비밀번호는 ${BOARD_LIMITS.passwordMaxLength}자 이하로 입력해 주세요.`
  }

  return !Object.values(
    fieldErrors,
  ).some(Boolean)
}

const handleSubmit = async () => {
  if (props.isSubmitting) {
    return
  }

  const isValid = validateForm()

  if (!isValid) {
    await focusFirstInvalidField()
    return
  }

  emit('submit', {
    category: form.category,
    title: form.title.trim(),
    content: form.content.trim(),
    password: form.password.trim(),
  })
}

const handleCancel = () => {
  if (props.isSubmitting) {
    return
  }

  emit('cancel')
}
</script>

<template>
  <form
    class="board-editor-form"
    novalidate
    @submit.prevent="handleSubmit"
  >
    <header class="board-editor-form__header">
      <div>
        <p>COMMUNITY EDITOR</p>

        <h2>{{ formHeading }}</h2>

        <span>{{ formDescription }}</span>
      </div>

      <span class="board-editor-form__mode">
        {{
          isEditMode
            ? 'EDIT MODE'
            : 'NEW RECORD'
        }}
      </span>
    </header>

    <div
      v-if="errorMessage"
      class="board-editor-form__error"
      role="alert"
    >
      <div aria-hidden="true">
        !
      </div>

      <div>
        <strong>
          요청을 처리하지 못했습니다.
        </strong>

        <p>{{ errorMessage }}</p>
      </div>
    </div>

    <fieldset class="board-editor-section">
      <legend>
        <span>01</span>

        <span>
          기록 분류
        </span>
      </legend>

      <p class="board-editor-section__description">
        작성할 기록의 성격과 가장 가까운
        분류를 하나 선택하세요.
      </p>

      <div
        class="board-editor-category-grid"
        data-board-field="category"
        tabindex="-1"
      >
        <label
          v-for="category in BOARD_CATEGORIES"
          :key="category.value"
          class="board-editor-category"
          :class="{
            'board-editor-category--active':
              form.category ===
              category.value,
          }"
        >
          <input
            v-model="form.category"
            type="radio"
            name="board-category"
            :value="category.value"
            :disabled="isSubmitting"
            @change="
              clearFieldError(
                'category',
              )
            "
          />

          <span class="board-editor-category__check">
            <span></span>
          </span>

          <span class="board-editor-category__content">
            <strong>
              {{ category.label }}
            </strong>

            <small
              v-if="
                category.value ===
                'review'
              "
            >
              직접 방문한 장소와 경험
            </small>

            <small
              v-else-if="
                category.value ===
                'tip'
              "
            >
              이동·이용에 도움이 되는 정보
            </small>

            <small
              v-else-if="
                category.value ===
                'question'
              "
            >
              장소와 여행에 관한 질문
            </small>

            <small v-else>
              함께 방문할 사람을 찾는 기록
            </small>
          </span>
        </label>
      </div>

      <p
        v-if="fieldErrors.category"
        class="board-editor-field-error"
      >
        {{ fieldErrors.category }}
      </p>
    </fieldset>

    <section class="board-editor-section">
      <header class="board-editor-section__heading">
        <div>
          <span>02</span>

          <label for="board-editor-title">
            기록 제목
          </label>
        </div>

        <small
          :class="{
            'board-editor-counter--limit':
              titleLength >=
              BOARD_LIMITS.titleMaxLength,
          }"
        >
          {{ titleLength }} /
          {{ BOARD_LIMITS.titleMaxLength }}
        </small>
      </header>

      <p class="board-editor-section__description">
        기록의 핵심 내용을 한눈에 알 수
        있도록 작성하세요.
      </p>

      <input
        id="board-editor-title"
        v-model="form.title"
        data-board-field="title"
        type="text"
        class="board-editor-title-input"
        :class="{
          'board-editor-field--error':
            fieldErrors.title,
        }"
        :maxlength="
          BOARD_LIMITS.titleMaxLength
        "
        placeholder="예: 비 오는 날 조용히 걷기 좋았던 서울숲"
        autocomplete="off"
        :disabled="isSubmitting"
        @input="
          clearFieldError('title')
        "
      />

      <p
        v-if="fieldErrors.title"
        class="board-editor-field-error"
      >
        {{ fieldErrors.title }}
      </p>
    </section>

    <section class="board-editor-section">
      <header class="board-editor-section__heading">
        <div>
          <span>03</span>

          <label for="board-editor-content">
            기록 내용
          </label>
        </div>

        <small
          :class="{
            'board-editor-counter--limit':
              contentLength >=
              BOARD_LIMITS.contentMaxLength,
          }"
        >
          {{ contentLength }} /
          {{ BOARD_LIMITS.contentMaxLength }}
        </small>
      </header>

      <p class="board-editor-section__description">
        개인 연락처나 민감한 개인정보를
        포함하지 않도록 주의하세요.
      </p>

      <textarea
        id="board-editor-content"
        v-model="form.content"
        data-board-field="content"
        class="board-editor-content-input"
        :class="{
          'board-editor-field--error':
            fieldErrors.content,
        }"
        :maxlength="
          BOARD_LIMITS.contentMaxLength
        "
        rows="15"
        placeholder="장소에서 경험한 내용이나 다른 이용자에게 도움이 될 정보를 작성하세요."
        :disabled="isSubmitting"
        @input="
          clearFieldError('content')
        "
      ></textarea>

      <p
        v-if="fieldErrors.content"
        class="board-editor-field-error"
      >
        {{ fieldErrors.content }}
      </p>
    </section>

    <section class="board-editor-section">
      <header class="board-editor-section__heading">
        <div>
          <span>04</span>

          <label for="board-editor-password">
            게시글 비밀번호
          </label>
        </div>

        <small>
          {{ passwordLength }} /
          {{ BOARD_LIMITS.passwordMaxLength }}
        </small>
      </header>

      <p class="board-editor-section__description">
        {{
          isEditMode
            ? '게시글 작성 시 사용한 비밀번호를 입력해야 수정할 수 있습니다.'
            : '게시글을 수정하거나 삭제할 때 사용할 비밀번호입니다.'
        }}
      </p>

      <div
        class="board-editor-password-field"
        :class="{
          'board-editor-field--error':
            fieldErrors.password,
        }"
      >
        <input
          id="board-editor-password"
          v-model="form.password"
          data-board-field="password"
          :type="
            showPassword
              ? 'text'
              : 'password'
          "
          :maxlength="
            BOARD_LIMITS.passwordMaxLength
          "
          :autocomplete="
            isEditMode
              ? 'current-password'
              : 'new-password'
          "
          placeholder="4자 이상의 비밀번호"
          :disabled="isSubmitting"
          @input="
            clearFieldError(
              'password',
            )
          "
        />

        <button
          type="button"
          :aria-pressed="showPassword"
          :aria-label="
            showPassword
              ? '비밀번호 숨기기'
              : '비밀번호 표시하기'
          "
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
        v-if="fieldErrors.password"
        class="board-editor-field-error"
      >
        {{ fieldErrors.password }}
      </p>

      <div class="board-editor-password-notice">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
          />

          <path d="M12 11v5" />
          <path d="M12 8h.01" />
        </svg>

        <p>
          이 게시판은 교육용 localStorage
          구조입니다. 다른 서비스에서 사용하는
          실제 비밀번호나 민감한 문자열을
          입력하지 마세요.
        </p>
      </div>
    </section>

    <footer class="board-editor-form__footer">
      <div>
        <strong>
          저장 전 확인
        </strong>

        <p>
          작성 내용은 현재 브라우저에만
          저장되며 다른 기기와 공유되지
          않습니다.
        </p>
      </div>

      <div class="board-editor-form__actions">
        <button
          type="button"
          class="board-editor-cancel-button"
          :disabled="isSubmitting"
          @click="handleCancel"
        >
          취소
        </button>

        <button
          type="submit"
          class="board-editor-submit-button"
          :disabled="isSubmitting"
        >
          <span>
            {{ submitButtonLabel }}
          </span>

          <span aria-hidden="true">
            →
          </span>
        </button>
      </div>
    </footer>
  </form>
</template>