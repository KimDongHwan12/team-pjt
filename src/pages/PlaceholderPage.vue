<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DefaultLayout from '../layouts/DefaultLayout.vue'

const route = useRoute()

const title = computed(() => {
  return route.meta.title ?? '기능 준비 중'
})

const description = computed(() => {
  return route.meta.description ?? '다음 개발 단계에서 구현할 예정입니다.'
})
</script>

<template>
  <DefaultLayout>
    <section class="page-section">
      <div class="page-container">
        <div class="placeholder-panel">
          <p class="eyebrow">COMING NEXT</p>

          <h1>{{ title }}</h1>

          <p>{{ description }}</p>

          <RouterLink to="/" class="button button--secondary">
            홈으로 돌아가기
          </RouterLink>
        </div>
      </div>
    </section>
  </DefaultLayout>
</template>