<script setup>
import {
  ref,
  watch,
} from 'vue'

import {
  useRoute,
  useRouter,
} from 'vue-router'

const route = useRoute()
const router = useRouter()

const searchKeyword = ref('')
const isMobileMenuOpen = ref(false)

const navigationItems = [
  {
    label: '장소 탐색',
    to: '/places',
  },
  {
    label: '코스 추천',
    to: '/recommend',
  },
  {
    label: '커뮤니티',
    to: '/board',
  },
  {
    label: '데이터 출처',
    to: '/data-sources',
  },
]

watch(
  () => route.fullPath,
  () => {
    isMobileMenuOpen.value = false

    if (route.path === '/places') {
      searchKeyword.value = String(
        route.query.q ?? '',
      )
    }
  },
  {
    immediate: true,
  },
)

const submitSearch = async () => {
  const normalizedKeyword =
    searchKeyword.value.trim()

  await router.push({
    name: 'places',

    query: normalizedKeyword
      ? {
          q: normalizedKeyword,
        }
      : {},
  })
}

const toggleMobileMenu = () => {
  isMobileMenuOpen.value =
    !isMobileMenuOpen.value
}
</script>

<template>
  <header class="global-header">
    <div class="global-header__inner">
      <RouterLink
        to="/"
        class="global-brand"
        aria-label="30 60 90 서울 틈새 여행 홈"
      >
        <span class="global-brand__numbers">
          <strong>30</strong>
          <strong>60</strong>
          <strong>90</strong>
        </span>

        <span class="global-brand__subtitle">
          서울 틈새 여행
        </span>
      </RouterLink>

      <form
        class="global-search"
        role="search"
        @submit.prevent="submitSearch"
      >
        <label
          for="global-search-input"
          class="sr-only"
        >
          서울 장소 검색
        </label>

        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <path
            d="m21 21-4.35-4.35m2.35-5.65a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
          />
        </svg>

        <input
          id="global-search-input"
          v-model="searchKeyword"
          type="search"
          placeholder="장소, 주소, 카테고리 검색"
          autocomplete="off"
        />

        <button type="submit">
          검색
        </button>
      </form>

      <nav
        class="global-navigation"
        aria-label="주요 메뉴"
      >
        <RouterLink
          v-for="item in navigationItems"
          :key="item.to"
          :to="item.to"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="global-header__actions">
        <RouterLink
          to="/about"
          class="header-icon-link"
          aria-label="서비스 소개"
          title="서비스 소개"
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
        </RouterLink>

        <button
          type="button"
          class="mobile-menu-button"
          :aria-expanded="isMobileMenuOpen"
          aria-controls="mobile-navigation"
          aria-label="모바일 메뉴 열기"
          @click="toggleMobileMenu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </div>

    <nav
      v-if="isMobileMenuOpen"
      id="mobile-navigation"
      class="mobile-navigation"
      aria-label="모바일 주요 메뉴"
    >
      <RouterLink
        v-for="item in navigationItems"
        :key="item.to"
        :to="item.to"
      >
        {{ item.label }}
      </RouterLink>

      <RouterLink to="/about">
        서비스 소개
      </RouterLink>
    </nav>
  </header>
</template>