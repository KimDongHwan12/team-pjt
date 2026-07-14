<script setup>
import { ref } from 'vue'

const isMenuOpen = ref(false)

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const closeMenu = () => {
  isMenuOpen.value = false
}
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div class="site-header__inner">
        <RouterLink
          to="/"
          class="brand"
          aria-label="30 60 90 홈으로 이동"
          @click="closeMenu"
        >
          <span class="brand__mark">30·60·90</span>
          <span class="brand__description">서울 틈새 여행</span>
        </RouterLink>

        <button
          type="button"
          class="menu-button"
          :aria-expanded="isMenuOpen"
          aria-controls="main-navigation"
          aria-label="메뉴 열기"
          @click="toggleMenu"
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          id="main-navigation"
          class="main-navigation"
          :class="{ 'main-navigation--open': isMenuOpen }"
          aria-label="주요 메뉴"
        >
          <RouterLink to="/recommend" @click="closeMenu">
            코스 추천
          </RouterLink>

          <RouterLink to="/places" @click="closeMenu">
            장소 탐색
          </RouterLink>

          <RouterLink to="/board" @click="closeMenu">
            커뮤니티
          </RouterLink>

          <RouterLink to="/data-sources" @click="closeMenu">
            데이터 출처
          </RouterLink>

          <RouterLink to="/about" @click="closeMenu">
            서비스 소개
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="site-main">
      <slot />
    </main>

    <footer class="site-footer">
      <div class="site-footer__inner">
        <p>
          30·60·90 — 서울에서 발견하는 짧고 특별한 지역 경험
        </p>

        <p>
          데이터 출처: 한국관광공사 TourAPI 4.0
        </p>
      </div>
    </footer>
  </div>
</template>