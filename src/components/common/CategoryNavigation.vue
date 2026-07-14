<script setup>
import {
  computed,
} from 'vue'

import {
  useRoute,
} from 'vue-router'

import {
  SEOUL_DATA_FILES,
} from '../../constants/dataFiles'

const route = useRoute()

const fixedItems = [
  {
    label: '전체',
    to: '/',
    type: 'home',
  },
  {
    label: '30분',
    to: {
      name: 'recommend',
      query: {
        duration: '30',
      },
    },
    type: 'duration',
  },
  {
    label: '60분',
    to: {
      name: 'recommend',
      query: {
        duration: '60',
      },
    },
    type: 'duration',
  },
  {
    label: '90분',
    to: {
      name: 'recommend',
      query: {
        duration: '90',
      },
    },
    type: 'duration',
  },
]

const categoryItems = SEOUL_DATA_FILES.map(
  (source) => ({
    label:
      source.shortLabel ||
      source.label,

    to: {
      name: 'places',

      query: {
        category: source.key,
      },
    },

    categoryKey: source.key,
    type: 'category',
  }),
)

const communityItem = {
  label: '커뮤니티',
  to: '/board',
  type: 'board',
}

const navigationItems = [
  ...fixedItems,
  ...categoryItems,
  communityItem,
]

const activeCategory = computed(() => {
  return String(
    route.query.category ?? '',
  )
})

const isItemActive = (item) => {
  if (item.type === 'home') {
    return route.path === '/'
  }

  if (item.type === 'board') {
    return route.path.startsWith(
      '/board',
    )
  }

  if (item.type === 'duration') {
    return (
      route.path === '/recommend' &&
      String(route.query.duration) ===
        String(
          item.to.query.duration,
        )
    )
  }

  if (item.type === 'category') {
    return (
      route.path === '/places' &&
      activeCategory.value ===
        item.categoryKey
    )
  }

  return false
}
</script>

<template>
  <div class="category-navigation">
    <nav
      class="category-navigation__inner"
      aria-label="빠른 카테고리"
    >
      <RouterLink
        v-for="item in navigationItems"
        :key="`${item.type}-${item.label}`"
        :to="item.to"
        class="category-navigation__item"
        :class="{
          'category-navigation__item--active':
            isItemActive(item),
        }"
      >
        {{ item.label }}
      </RouterLink>
    </nav>
  </div>
</template>