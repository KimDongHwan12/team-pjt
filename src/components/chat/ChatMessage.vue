<script setup>
import {
  computed,
} from 'vue'

import {
  getBoardCategoryLabel,
} from '../../constants/board'

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
})

const isUserMessage = computed(() => {
  return props.message.role === 'user'
})

const isAssistantMessage = computed(() => {
  return props.message.role === 'assistant'
})

const providerLabel = computed(() => {
  if (isUserMessage.value) {
    return '사용자'
  }

  return props.message.provider === 'openai'
    ? 'OpenAI 응답'
    : '서울 데이터 로컬 검색'
})

const formattedTime = computed(() => {
  const date = new Date(
    props.message.createdAt,
  )

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return ''
  }

  return new Intl.DateTimeFormat(
    'ko-KR',
    {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    },
  ).format(date)
})

const places = computed(() => {
  return Array.isArray(
    props.message.places,
  )
    ? props.message.places
    : []
})

const boardPosts = computed(() => {
  return Array.isArray(
    props.message.boardPosts,
  )
    ? props.message.boardPosts
    : []
})

const hasReferences = computed(() => {
  return (
    places.value.length > 0 ||
    boardPosts.value.length > 0
  )
})

const getPlaceRoute = (place) => {
  return {
    name: 'place-detail',

    params: {
      id: place.id,
    },

    query: {
      category: place.typeKey,
    },
  }
}

const getBoardRoute = (post) => {
  return {
    name: 'board-detail',

    params: {
      id: post.id,
    },
  }
}
</script>

<template>
  <article
    class="chat-message"
    :class="{
      'chat-message--user':
        isUserMessage,

      'chat-message--assistant':
        isAssistantMessage,

      'chat-message--openai':
        message.provider === 'openai',
    }"
  >
    <div
      class="chat-message__avatar"
      aria-hidden="true"
    >
      <svg
        v-if="isUserMessage"
        viewBox="0 0 24 24"
      >
        <circle
          cx="12"
          cy="8"
          r="4"
        />

        <path
          d="M4 21a8 8 0 0 1 16 0"
        />
      </svg>

      <svg
        v-else
        viewBox="0 0 24 24"
      >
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
    </div>

    <div class="chat-message__body">
      <header class="chat-message__meta">
        <div>
          <strong>
            {{
              isUserMessage
                ? '나'
                : '30·60·90 안내'
            }}
          </strong>

          <span
            class="chat-message__provider"
            :class="{
              'chat-message__provider--openai':
                message.provider ===
                'openai',

              'chat-message__provider--local':
                message.provider !==
                'openai',
            }"
          >
            {{ providerLabel }}
          </span>
        </div>

        <time
          v-if="formattedTime"
          :datetime="message.createdAt"
        >
          {{ formattedTime }}
        </time>
      </header>

      <div class="chat-message__bubble">
        <p class="chat-message__text">
          {{ message.text }}
        </p>

        <div
          v-if="message.notice"
          class="chat-message__notice"
          role="note"
        >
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

          <p>{{ message.notice }}</p>
        </div>
      </div>

      <section
        v-if="hasReferences"
        class="chat-message__references"
        aria-label="답변 관련 자료"
      >
        <div
          v-if="places.length"
          class="chat-message__reference-group"
        >
          <header>
            <div>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
                />

                <circle
                  cx="12"
                  cy="10"
                  r="2.5"
                />
              </svg>

              <strong>
                관련 서울 장소
              </strong>
            </div>

            <span>
              {{ places.length }}개
            </span>
          </header>

          <div class="chat-message__place-list">
            <RouterLink
              v-for="place in places"
              :key="`${place.typeKey}-${place.id}`"
              :to="getPlaceRoute(place)"
              class="chat-message__place-card"
            >
              <div>
                <span>
                  {{
                    place.typeLabel ||
                    '서울 장소'
                  }}
                </span>

                <strong>
                  {{ place.title }}
                </strong>

                <p>
                  {{
                    place.address ||
                    '주소 정보 없음'
                  }}
                </p>
              </div>

              <span
                class="chat-message__reference-arrow"
                aria-hidden="true"
              >
                →
              </span>
            </RouterLink>
          </div>
        </div>

        <div
          v-if="boardPosts.length"
          class="chat-message__reference-group"
        >
          <header>
            <div>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 4h16v14H8l-4 3Z"
                />

                <path d="M8 9h8" />
                <path d="M8 13h5" />
              </svg>

              <strong>
                관련 커뮤니티 기록
              </strong>
            </div>

            <span>
              {{ boardPosts.length }}개
            </span>
          </header>

          <div class="chat-message__board-list">
            <RouterLink
              v-for="post in boardPosts"
              :key="post.id"
              :to="getBoardRoute(post)"
              class="chat-message__board-card"
            >
              <div>
                <span>
                  {{
                    getBoardCategoryLabel(
                      post.category,
                    )
                  }}
                </span>

                <strong>
                  {{ post.title }}
                </strong>
              </div>

              <span
                class="chat-message__reference-arrow"
                aria-hidden="true"
              >
                →
              </span>
            </RouterLink>
          </div>
        </div>
      </section>
    </div>
  </article>
</template>