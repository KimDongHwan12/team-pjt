<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true,
  },

  totalPages: {
    type: Number,
    required: true,
  },
})

const emit = defineEmits(['change'])

const visiblePages = computed(() => {
  const maximumVisiblePages = 5

  if (props.totalPages <= maximumVisiblePages) {
    return Array.from(
      {
        length: props.totalPages,
      },
      (_, index) => index + 1,
    )
  }

  const startPage = Math.max(
    1,
    Math.min(
      props.currentPage - 2,
      props.totalPages - maximumVisiblePages + 1,
    ),
  )

  const endPage = Math.min(
    props.totalPages,
    startPage + maximumVisiblePages - 1,
  )

  return Array.from(
    {
      length: endPage - startPage + 1,
    },
    (_, index) => startPage + index,
  )
})

const changePage = (page) => {
  if (
    page < 1 ||
    page > props.totalPages ||
    page === props.currentPage
  ) {
    return
  }

  emit('change', page)
}
</script>

<template>
  <nav
    v-if="totalPages > 1"
    class="pagination"
    aria-label="장소 목록 페이지 이동"
  >
    <button
      type="button"
      class="pagination__button"
      :disabled="currentPage <= 1"
      aria-label="이전 페이지"
      @click="changePage(currentPage - 1)"
    >
      이전
    </button>

    <button
      v-for="page in visiblePages"
      :key="page"
      type="button"
      class="pagination__number"
      :class="{
        'pagination__number--active': page === currentPage,
      }"
      :aria-current="page === currentPage ? 'page' : undefined"
      @click="changePage(page)"
    >
      {{ page }}
    </button>

    <button
      type="button"
      class="pagination__button"
      :disabled="currentPage >= totalPages"
      aria-label="다음 페이지"
      @click="changePage(currentPage + 1)"
    >
      다음
    </button>
  </nav>
</template>