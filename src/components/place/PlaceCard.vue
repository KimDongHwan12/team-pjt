<script setup>
import PlaceImage from './PlaceImage.vue'
import RatingSummary from '../rating/RatingSummary.vue'

defineProps({
  place: {
    type: Object,
    required: true,
  },
})
</script>

<template>
  <article class="place-card">
    <RouterLink
      :to="{
        name: 'place-detail',
        params: {
          id: place.id,
        },
        query: {
          category: place.typeKey,
        },
      }"
      class="place-card__link"
    >
      <div class="place-card__image">
        <PlaceImage
          :src="place.imageUrl"
          :alt="`${place.title} 대표 이미지`"
        />

        <span class="place-card__type">
          {{ place.typeLabel }}
        </span>
      </div>

      <div class="place-card__body">
        <h2>{{ place.title }}</h2>

        <p class="place-card__address">
          {{ place.address || '주소 정보 없음' }}
        </p>

        <div class="place-card__footer">
          <span>상세 정보</span>
          <span aria-hidden="true">→</span>
        </div>
      </div>
    </RouterLink>
  </article>
</template>