<script setup>
import DashboardCard from '../common/DashboardCard.vue'
import SectionHeader from '../common/SectionHeader.vue'

import {
  getBoardCategoryLabel,
} from '../../constants/board'

import {
  formatShortDate,
} from '../../utils/date'

defineProps({
  posts: {
    type: Array,
    default() {
      return []
    },
  },
})
</script>

<template>
  <DashboardCard
    class="home-board-panel"
    elevated
  >
    <SectionHeader
      eyebrow="COMMUNITY"
      title="서울 이야기"
      description="현재 브라우저에 저장된 최근 커뮤니티 게시글입니다."
      link-to="/board"
      link-label="게시판"
    />

    <div
      v-if="posts.length"
      class="home-board-list"
    >
      <RouterLink
        v-for="post in posts"
        :key="post.id"
        :to="{
          name: 'board-detail',

          params: {
            id: post.id,
          },
        }"
        class="home-board-item"
      >
        <span class="home-board-item__category">
          {{
            getBoardCategoryLabel(
              post.category,
            )
          }}
        </span>

        <div class="home-board-item__content">
          <strong>{{ post.title }}</strong>

          <small>
            {{
              formatShortDate(
                post.createdAt,
              )
            }}
            · 조회 {{ post.viewCount }}
          </small>
        </div>

        <span
          class="home-board-item__arrow"
          aria-hidden="true"
        >
          →
        </span>
      </RouterLink>
    </div>

    <div
      v-else
      class="home-board-empty"
    >
      <div aria-hidden="true">
        ✎
      </div>

      <strong>
        아직 작성된 글이 없습니다.
      </strong>

      <p>
        서울에서 발견한 장소와 경험을
        첫 번째로 공유해 보세요.
      </p>

      <RouterLink
        to="/board/write"
        class="dashboard-primary-link"
      >
        게시글 작성
      </RouterLink>
    </div>
  </DashboardCard>
</template>