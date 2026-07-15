<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import ChatMessage from './ChatMessage.vue'

import {
  CHAT_MAX_INPUT_LENGTH,
  CHAT_MAX_MESSAGES,
  CHAT_STORAGE_KEY,
  CHAT_SUGGESTED_QUESTIONS,
} from '../../constants/chat'

import {
  clearStoredChatMessages,
  createChatMessage,
  getStoredChatMessages,
  saveChatMessages,
} from '../../services/chatHistoryService'

import {
  createChatReply,
} from '../../services/chatService'

import {
  getOpenAiModel,
  isOpenAiConfigured,
} from '../../services/openAiChatService'

const isOpen = ref(false)
const isSubmitting = ref(false)
const isClearConfirmVisible = ref(false)

const draft = ref('')

const messages = ref(
  getStoredChatMessages(),
)

const messageList = ref(null)
const composerInput = ref(null)
const launcherButton = ref(null)

const hasOpenAiKey =
  isOpenAiConfigured()

const openAiModel =
  getOpenAiModel()

const inputLength = computed(() => {
  return draft.value.length
})

const canSubmit = computed(() => {
  return (
    !isSubmitting.value &&
    Boolean(draft.value.trim()) &&
    inputLength.value <=
      CHAT_MAX_INPUT_LENGTH
  )
})

const hasUserConversation = computed(() => {
  return messages.value.some(
    (message) => {
      return message.role === 'user'
    },
  )
})

const modeLabel = computed(() => {
  return hasOpenAiKey
    ? `${openAiModel} API 키 감지됨`
    : '서울 데이터 로컬 검색 모드'
})

const modeDescription = computed(() => {
  return hasOpenAiKey
    ? '질문 시 API 호출을 시도하며, 실패하면 로컬 검색으로 전환합니다.'
    : 'OpenAI API 없이 연결된 서울 JSON과 커뮤니티 기록을 검색합니다.'
})

const scrollToLatestMessage = async ({
  behavior = 'smooth',
} = {}) => {
  await nextTick()

  const element = messageList.value

  if (!element) {
    return
  }

  element.scrollTo({
    top: element.scrollHeight,
    behavior,
  })
}

const focusComposer = async () => {
  await nextTick()
  composerInput.value?.focus()
}

const appendMessage = (message) => {
  if (!message) {
    return
  }

  messages.value = [
    ...messages.value,
    message,
  ].slice(-CHAT_MAX_MESSAGES)
}

const openChat = async () => {
  isOpen.value = true
  isClearConfirmVisible.value = false

  await scrollToLatestMessage({
    behavior: 'auto',
  })

  await focusComposer()
}

const closeChat = async () => {
  if (isSubmitting.value) {
    return
  }

  isOpen.value = false
  isClearConfirmVisible.value = false

  await nextTick()
  launcherButton.value?.focus()
}

const toggleChat = async () => {
  if (isOpen.value) {
    await closeChat()
    return
  }

  await openChat()
}

const sendQuestion = async (
  question,
) => {
  const normalizedQuestion =
    String(question ?? '').trim()

  if (
    !normalizedQuestion ||
    isSubmitting.value ||
    normalizedQuestion.length >
      CHAT_MAX_INPUT_LENGTH
  ) {
    return
  }

  const historySnapshot =
    messages.value.slice(-6)

  const userMessage =
    createChatMessage({
      role: 'user',
      text: normalizedQuestion,
    })

  appendMessage(userMessage)

  draft.value = ''
  isClearConfirmVisible.value = false
  isSubmitting.value = true

  await scrollToLatestMessage()

  try {
    const reply =
      await createChatReply({
        question:
          normalizedQuestion,

        history:
          historySnapshot,
      })

    const assistantMessage =
      createChatMessage({
        role: 'assistant',

        text:
          reply.text,

        provider:
          reply.provider,

        places:
          reply.places,

        boardPosts:
          reply.boardPosts,

        notice:
          reply.notice,
      })

    appendMessage(
      assistantMessage,
    )
  } catch (error) {
    console.error(
      '챗봇 답변을 생성하지 못했습니다.',
      error,
    )

    const failureMessage =
      createChatMessage({
        role: 'assistant',

        provider: 'local',

        text:
          '답변을 생성하지 못했습니다. 잠시 후 다시 시도하거나 장소명, 지역명 또는 관심 분야를 입력해 주세요.',

        notice:
          error instanceof Error
            ? error.message
            : '알 수 없는 오류가 발생했습니다.',
      })

    appendMessage(
      failureMessage,
    )
  } finally {
    isSubmitting.value = false

    await scrollToLatestMessage()
    await focusComposer()
  }
}

const handleSubmit = async () => {
  if (!canSubmit.value) {
    return
  }

  await sendQuestion(
    draft.value,
  )
}

const handleSuggestion = async (
  question,
) => {
  if (isSubmitting.value) {
    return
  }

  draft.value = question

  await sendQuestion(question)
}

const handleComposerKeydown = async (
  event,
) => {
  if (
    event.key !== 'Enter' ||
    event.shiftKey
  ) {
    return
  }

  event.preventDefault()

  await handleSubmit()
}

const requestClearConversation = () => {
  if (
    !hasUserConversation.value ||
    isSubmitting.value
  ) {
    return
  }

  isClearConfirmVisible.value = true
}

const cancelClearConversation = () => {
  isClearConfirmVisible.value = false
}

const clearConversation = async () => {
  if (isSubmitting.value) {
    return
  }

  messages.value =
    clearStoredChatMessages()

  draft.value = ''
  isClearConfirmVisible.value = false

  await scrollToLatestMessage({
    behavior: 'auto',
  })

  await focusComposer()
}

const handleGlobalKeydown = (
  event,
) => {
  if (
    event.key === 'Escape' &&
    isOpen.value &&
    !isSubmitting.value
  ) {
    closeChat()
  }
}

const handleStorageChange = (
  event,
) => {
  if (
    event.key !==
    CHAT_STORAGE_KEY
  ) {
    return
  }

  messages.value =
    getStoredChatMessages()

  if (isOpen.value) {
    scrollToLatestMessage({
      behavior: 'auto',
    })
  }
}

watch(
  messages,
  (nextMessages) => {
    saveChatMessages(
      nextMessages,
    )
  },
  {
    deep: true,
  },
)

watch(
  isOpen,
  (nextIsOpen) => {
    if (
      typeof document ===
      'undefined'
    ) {
      return
    }

    document.body.classList.toggle(
      'chatbot-widget-open',
      nextIsOpen,
    )
  },
)

onMounted(() => {
  window.addEventListener(
    'keydown',
    handleGlobalKeydown,
  )

  window.addEventListener(
    'storage',
    handleStorageChange,
  )
})

onBeforeUnmount(() => {
  window.removeEventListener(
    'keydown',
    handleGlobalKeydown,
  )

  window.removeEventListener(
    'storage',
    handleStorageChange,
  )

  document.body.classList.remove(
    'chatbot-widget-open',
  )
})
</script>

<template>
  <div
    class="chatbot-widget"
    :class="{
      'chatbot-widget--open':
        isOpen,
    }"
  >
    <Transition name="chatbot-panel">
      <section
        v-if="isOpen"
        id="seoul-chatbot-panel"
        class="chatbot-widget__panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="seoul-chatbot-title"
      >
        <header class="chatbot-widget__header">
          <div class="chatbot-widget__brand">
            <div
              class="chatbot-widget__brand-icon"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24">
                <rect
                  x="4"
                  y="6"
                  width="16"
                  height="13"
                  rx="4"
                />

                <path d="M9 11h.01" />
                <path d="M15 11h.01" />
                <path d="M9 15h6" />
                <path d="M12 2v4" />
              </svg>

              <span></span>
            </div>

            <div>
              <p>SEOUL DATA ASSISTANT</p>

              <h2 id="seoul-chatbot-title">
                30·60·90 서울 안내
              </h2>
            </div>
          </div>

          <div class="chatbot-widget__header-actions">
            <button
              type="button"
              class="chatbot-widget__reset-button"
              :disabled="
                !hasUserConversation ||
                isSubmitting
              "
              aria-label="대화 기록 초기화"
              @click="
                requestClearConversation
              "
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="M20 11a8 8 0 1 0-2.34 5.66"
                />

                <path d="M20 4v7h-7" />
              </svg>
            </button>

            <button
              type="button"
              class="chatbot-widget__close-button"
              aria-label="서울 안내 챗봇 닫기"
              :disabled="isSubmitting"
              @click="closeChat"
            >
              ×
            </button>
          </div>
        </header>

        <section class="chatbot-widget__mode">
          <div
            class="chatbot-widget__mode-status"
            :class="{
              'chatbot-widget__mode-status--api':
                hasOpenAiKey,

              'chatbot-widget__mode-status--local':
                !hasOpenAiKey,
            }"
          >
            <span aria-hidden="true"></span>

            <strong>
              {{ modeLabel }}
            </strong>
          </div>

          <p>{{ modeDescription }}</p>
        </section>

        <section
          v-if="isClearConfirmVisible"
          class="chatbot-widget__clear-confirm"
          role="alertdialog"
          aria-label="대화 기록 초기화 확인"
        >
          <div>
            <strong>
              대화 기록을 초기화할까요?
            </strong>

            <p>
              현재 브라우저에 저장된 챗봇
              대화 기록이 삭제됩니다.
            </p>
          </div>

          <div>
            <button
              type="button"
              @click="
                cancelClearConversation
              "
            >
              취소
            </button>

            <button
              type="button"
              class="chatbot-widget__clear-confirm-button"
              @click="clearConversation"
            >
              초기화
            </button>
          </div>
        </section>

        <div
          ref="messageList"
          class="chatbot-widget__messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          :aria-busy="isSubmitting"
        >
          <ChatMessage
            v-for="message in messages"
            :key="message.id"
            :message="message"
          />

          <article
            v-if="isSubmitting"
            class="chat-message chat-message--assistant chat-message--loading"
            role="status"
          >
            <div
              class="chat-message__avatar"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24">
                <rect
                  x="4"
                  y="6"
                  width="16"
                  height="13"
                  rx="4"
                />

                <path d="M9 11h.01" />
                <path d="M15 11h.01" />
                <path d="M9 15h6" />
              </svg>
            </div>

            <div class="chat-message__body">
              <header class="chat-message__meta">
                <div>
                  <strong>
                    30·60·90 안내
                  </strong>

                  <span class="chat-message__provider chat-message__provider--local">
                    검색 중
                  </span>
                </div>
              </header>

              <div class="chat-message__bubble">
                <div
                  class="chatbot-typing-indicator"
                  aria-label="답변을 생성하고 있습니다."
                >
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <p class="chatbot-typing-text">
                  서울 장소와 커뮤니티 기록을
                  확인하고 있습니다.
                </p>
              </div>
            </div>
          </article>
        </div>

        <section
          v-if="
            !hasUserConversation &&
            !isSubmitting
          "
          class="chatbot-widget__suggestions"
          aria-label="추천 질문"
        >
          <header>
            <span>QUICK QUESTIONS</span>

            <strong>
              이런 질문으로 시작해 보세요.
            </strong>
          </header>

          <div>
            <button
              v-for="question in CHAT_SUGGESTED_QUESTIONS"
              :key="question"
              type="button"
              @click="
                handleSuggestion(
                  question,
                )
              "
            >
              <span>{{ question }}</span>

              <span aria-hidden="true">
                →
              </span>
            </button>
          </div>
        </section>

        <form
          class="chatbot-widget__composer"
          @submit.prevent="handleSubmit"
        >
          <label
            for="seoul-chatbot-input"
            class="sr-only"
          >
            서울 장소 또는 커뮤니티 질문 입력
          </label>

          <div class="chatbot-widget__input-field">
            <textarea
              id="seoul-chatbot-input"
              ref="composerInput"
              v-model="draft"
              rows="1"
              :maxlength="
                CHAT_MAX_INPUT_LENGTH
              "
              placeholder="서울 장소, 지역명, 관심 분야를 질문하세요."
              :disabled="isSubmitting"
              @keydown="
                handleComposerKeydown
              "
            ></textarea>

            <button
              type="submit"
              class="chatbot-widget__send-button"
              :disabled="!canSubmit"
              aria-label="질문 전송"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="m22 2-7 20-4-9-9-4Z"
                />

                <path d="M22 2 11 13" />
              </svg>
            </button>
          </div>

          <footer class="chatbot-widget__composer-footer">
            <span>
              Enter 전송 · Shift+Enter 줄바꿈
            </span>

            <span
              :class="{
                'chatbot-widget__counter--limit':
                  inputLength >=
                  CHAT_MAX_INPUT_LENGTH,
              }"
            >
              {{ inputLength }} /
              {{ CHAT_MAX_INPUT_LENGTH }}
            </span>
          </footer>
        </form>

        <footer class="chatbot-widget__footer">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path
              d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"
            />

            <path d="m9 12 2 2 4-4" />
          </svg>

          <p>
            데이터에 없는 운영시간·가격·휴무일은
            추정하지 않습니다. 대화 기록은 현재
            브라우저에만 저장됩니다.
          </p>
        </footer>
      </section>
    </Transition>

    <button
      ref="launcherButton"
      type="button"
      class="chatbot-widget__launcher"
      :class="{
        'chatbot-widget__launcher--active':
          isOpen,
      }"
      :aria-expanded="isOpen"
      aria-controls="seoul-chatbot-panel"
      :aria-label="
        isOpen
          ? '서울 안내 챗봇 닫기'
          : '서울 안내 챗봇 열기'
      "
      @click="toggleChat"
    >
      <svg
        v-if="!isOpen"
        aria-hidden="true"
        viewBox="0 0 24 24"
      >
        <path
          d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6a8 8 0 1 1 18-5Z"
        />

        <path d="M8 11h.01" />
        <path d="M12 11h.01" />
        <path d="M16 11h.01" />
      </svg>

      <span
        v-if="!isOpen"
        class="chatbot-widget__launcher-copy"
      >
        <strong>서울 안내</strong>

        <small>
          장소·커뮤니티 검색
        </small>
      </span>

      <span
        v-else
        class="chatbot-widget__launcher-close"
        aria-hidden="true"
      >
        ×
      </span>

      <span
        v-if="!isOpen"
        class="chatbot-widget__launcher-status"
        aria-hidden="true"
      ></span>
    </button>
  </div>
</template>