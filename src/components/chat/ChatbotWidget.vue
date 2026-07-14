<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
} from 'vue'

import ChatMessage from './ChatMessage.vue'

import {
  CHAT_MAX_INPUT_LENGTH,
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
const isSending = ref(false)

const inputMessage = ref('')
const messages = ref(
  getStoredChatMessages(),
)

const messageListElement = ref(null)
const textareaElement = ref(null)

const normalizedInput = computed(() => {
  return inputMessage.value.trim()
})

const remainingLength = computed(() => {
  return (
    CHAT_MAX_INPUT_LENGTH -
    inputMessage.value.length
  )
})

const canSend = computed(() => {
  return (
    normalizedInput.value.length > 0 &&
    !isSending.value
  )
})

const showSuggestions = computed(() => {
  return messages.value.length <= 1
})

const apiStatusLabel = computed(() => {
  return isOpenAiConfigured()
    ? `${getOpenAiModel()} 연결 설정`
    : '로컬 데이터 검색 모드'
})

const scrollToBottom = async () => {
  await nextTick()

  const element =
    messageListElement.value

  if (!element) {
    return
  }

  element.scrollTop =
    element.scrollHeight
}

const openChat = async () => {
  isOpen.value = true

  await scrollToBottom()
  textareaElement.value?.focus()
}

const closeChat = () => {
  isOpen.value = false
}

const addMessage = (message) => {
  messages.value = [
    ...messages.value,
    message,
  ]

  saveChatMessages(messages.value)
}

const sendMessage = async (
  suggestedQuestion = '',
) => {
  const question = String(
    suggestedQuestion ||
      normalizedInput.value,
  ).trim()

  if (!question || isSending.value) {
    return
  }

  const previousHistory = [
    ...messages.value,
  ]

  addMessage(
    createChatMessage({
      role: 'user',
      text: question,
    }),
  )

  inputMessage.value = ''
  isSending.value = true

  await scrollToBottom()

  try {
    const reply =
      await createChatReply({
        question,
        history: previousHistory,
      })

    addMessage(
      createChatMessage({
        role: 'assistant',
        text: reply.text,
        provider: reply.provider,
        places: reply.places,
        boardPosts:
          reply.boardPosts,
        notice: reply.notice,
      }),
    )
  } catch (error) {
    console.error(
      '챗봇 답변 생성 실패:',
      error,
    )

    addMessage(
      createChatMessage({
        role: 'assistant',
        text:
          '답변을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        provider: 'local',
        notice:
          error instanceof Error
            ? error.message
            : '',
      }),
    )
  } finally {
    isSending.value = false
    await scrollToBottom()
    textareaElement.value?.focus()
  }
}

const handleTextareaKeydown = (
  event,
) => {
  if (
    event.key === 'Enter' &&
    !event.shiftKey
  ) {
    event.preventDefault()
    sendMessage()
  }
}

const clearChat = async () => {
  messages.value =
    clearStoredChatMessages()

  inputMessage.value = ''

  await scrollToBottom()
}

const handleDocumentKeydown = (
  event,
) => {
  if (
    event.key === 'Escape' &&
    isOpen.value
  ) {
    closeChat()
  }
}

onMounted(() => {
  document.addEventListener(
    'keydown',
    handleDocumentKeydown,
  )
})

onBeforeUnmount(() => {
  document.removeEventListener(
    'keydown',
    handleDocumentKeydown,
  )
})
</script>

<template>
  <div
    class="chatbot-widget"
    :class="{
      'chatbot-widget--open': isOpen,
    }"
  >
    <button
      v-if="!isOpen"
      type="button"
      class="chatbot-floating-button"
      aria-label="서울 안내 챗봇 열기"
      @click="openChat"
    >
      <span aria-hidden="true">30</span>

      <strong>AI</strong>

      <small>서울 안내</small>
    </button>

    <section
      v-if="isOpen"
      class="chatbot-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby="chatbot-title"
    >
      <header class="chatbot-panel__header">
        <div>
          <p>30 · 60 · 90</p>

          <h2 id="chatbot-title">
            서울 안내 챗봇
          </h2>

          <span
            class="chatbot-api-status"
            :class="{
              'chatbot-api-status--connected':
                isOpenAiConfigured(),
            }"
          >
            {{ apiStatusLabel }}
          </span>
        </div>

        <div class="chatbot-panel__header-actions">
          <button
            type="button"
            aria-label="채팅 기록 초기화"
            title="채팅 기록 초기화"
            @click="clearChat"
          >
            초기화
          </button>

          <button
            type="button"
            aria-label="챗봇 닫기"
            title="챗봇 닫기"
            @click="closeChat"
          >
            ×
          </button>
        </div>
      </header>

      <div
        ref="messageListElement"
        class="chatbot-message-list"
        aria-live="polite"
      >
        <ChatMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
        />

        <div
          v-if="showSuggestions"
          class="chatbot-suggestions"
        >
          <p>이렇게 질문해 보세요.</p>

          <button
            v-for="question in CHAT_SUGGESTED_QUESTIONS"
            :key="question"
            type="button"
            @click="sendMessage(question)"
          >
            {{ question }}
          </button>
        </div>

        <div
          v-if="isSending"
          class="chatbot-typing"
          role="status"
        >
          <span></span>
          <span></span>
          <span></span>

          <p>
            서울 데이터를 확인하고 있습니다.
          </p>
        </div>
      </div>

      <footer class="chatbot-composer">
        <label
          for="chatbot-input"
          class="sr-only"
        >
          챗봇 질문 입력
        </label>

        <textarea
          id="chatbot-input"
          ref="textareaElement"
          v-model="inputMessage"
          rows="2"
          :maxlength="
            CHAT_MAX_INPUT_LENGTH
          "
          placeholder="서울 장소나 게시글을 질문하세요."
          :disabled="isSending"
          @keydown="
            handleTextareaKeydown
          "
        />

        <div class="chatbot-composer__bottom">
          <span>
            {{ remainingLength }}자
          </span>

          <button
            type="button"
            :disabled="!canSend"
            @click="sendMessage()"
          >
            보내기
          </button>
        </div>

        <p>
          AI 답변은 제공된 서울 데이터와
          브라우저 게시글을 기준으로 하며,
          실제 운영 정보는 방문 전에 확인해야
          합니다.
        </p>
      </footer>
    </section>
  </div>
</template>