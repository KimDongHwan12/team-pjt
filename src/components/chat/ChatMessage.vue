<script setup>
import {
  computed,
} from 'vue'

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
})

const formattedTime = computed(() => {
  if (!props.message.createdAt) {
    return ''
  }

  const date = new Date(
    props.message.createdAt,
  )

  if (Number.isNaN(date.getTime())) {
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

const providerLabel = computed(() => {
  if (
    props.message.role !== 'assistant'
  ) {
    return ''
  }

  return props.message.provider ===
    'openai'
    ? 'AI 응답'
    : '데이터 검색'
})
</script>

<template>
  <article
    class="chat-message"
    :class="[
      `chat-message--${message.role}`,
    ]"
  >
    <div class="chat-message__meta">
      <span>
        {{
          message.role === 'user'
            ? '나'
            : '30·60·90'
        }}
      </span>

      <small v-if="providerLabel">
        {{ providerLabel }}
      </small>

      <time v-if="formattedTime">
        {{ formattedTime }}
      </time>
    </div>

    <div class="chat-message__bubble">
      <p>{{ message.text }}</p>

      <div
        v-if="message.places?.length"
        class="chat-message__references"
      >
        <strong>관련 장소</strong>

        <RouterLink
          v-for="place in message.places"
          :key="`${place.typeKey}-${place.id}`"
          :to="{
            name: 'place-detail',
            params: {
              id: place.id,
            },
            query: {
              category: place.typeKey,
            },
          }"
          class="chat-reference-card"
        >
          <span>
            {{
              place.typeLabel ||
              '서울 장소'
            }}
          </span>

          <b>{{ place.title }}</b>

          <small>
            {{
              place.address ||
              '주소 정보 없음'
            }}
          </small>
        </RouterLink>
      </div>

      <div
        v-if="message.boardPosts?.length"
        class="chat-message__references"
      >
        <strong>관련 게시글</strong>

        <RouterLink
          v-for="post in message.boardPosts"
          :key="post.id"
          :to="{
            name: 'board-detail',
            params: {
              id: post.id,
            },
          }"
          class="chat-reference-card"
        >
          <span>커뮤니티</span>
          <b>{{ post.title }}</b>
        </RouterLink>
      </div>

      <p
        v-if="message.notice"
        class="chat-message__notice"
      >
        {{ message.notice }}
      </p>
    </div>
  </article>
</template>