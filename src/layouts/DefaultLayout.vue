<script setup>
import AppHeader from '../components/common/AppHeader.vue'
import CategoryNavigation from '../components/common/CategoryNavigation.vue'
</script>

<template>
  <div class="app-shell">
    <AppHeader />

    <CategoryNavigation />

    <main class="app-main">
      <slot />
    </main>

    <footer class="global-footer">
      <div class="global-footer__inner">
        <div>
          <RouterLink
            to="/"
            class="global-footer__brand"
          >
            30 60 90
          </RouterLink>

          <p>
            지금 생긴 여유 시간에 맞는
            서울의 장소를 발견합니다.
          </p>
        </div>

        <nav aria-label="하단 메뉴">
          <RouterLink to="/places">
            장소 탐색
          </RouterLink>

          <RouterLink to="/recommend">
            코스 추천
          </RouterLink>

          <RouterLink to="/board">
            커뮤니티
          </RouterLink>

          <RouterLink to="/data-sources">
            데이터 출처
          </RouterLink>
        </nav>

        <p class="global-footer__source">
          한국관광공사 TourAPI 4.0
          · 공공누리 제3유형
        </p>
      </div>
    </footer>
  </div>
</template>