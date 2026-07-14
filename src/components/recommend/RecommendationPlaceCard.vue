<script setup>
import { computed } from 'vue'

import PlaceImage from '../place/PlaceImage.vue'
import RatingSummary from '../rating/RatingSummary.vue'

import {
  formatDistance,
} from '../../utils/distance'

const props = defineProps({
  place: {
    type: Object,
    required: true,
  },

  usesCurrentLocation: {
    type: Boolean,
    default: false,
  },
})

const distanceDescription = computed(() => {
  if (
    props.place.sequence === 1 &&
    props.usesCurrentLocation &&
    Number.isFinite(
      props.place.distanceFromOriginKm,
    )
  ) {
    return `현재 위치에서 직선거리 ${formatDistance(
      props.place.distanceFromOriginKm,
    )}`
  }

  if (
    props.place.sequence > 1 &&
    Number.isFinite(
      props.place.distanceFromPreviousKm,
    )
  ) {
    return `이전 장소에서 직선거리 ${formatDistance(
      props.place.distanceFromPreviousKm,
    )}`
  }

  return '추천 코스의 첫 번째 장소'
})
</script>

<template>
  <article class="recommendation-place-card">
    <div class="recommendation-place-card__sequence">
      <span>COURSE</span>
      <strong>
        {{
          String(place.sequence).padStart(2, '0')
        }}
      </strong>
    </div>

    <div class="recommendation-place-card__image">
      <PlaceImage
        :src="place.imageUrl"
        :alt="`${place.title} 대표 이미지`"
      />
    </div>

    <div class="recommendation-place-card__content">
      <div class="recommendation-place-card__meta">
        <span>{{ place.typeLabel }}</span>

        <span>
          약 {{ place.recommendedStayMinutes }}분 체류
        </span>
      </div>

      <h3>{{ place.title }}</h3>

      <p class="recommendation-place-card__address">
        {{ place.address || '주소 정보 없음' }}
      </p>

      <p class="recommendation-place-card__distance">
  {{ distanceDescription }}
</p>

<RatingSummary
  :poi-id="place.id"
  compact
/>

<ul
  v-if="place.recommendationReasons.length"
        class="recommendation-reason-list"
        aria-label="추천 이유"
      >
        <li
          v-for="reason in place.recommendationReasons"
          :key="reason"
        >
          {{ reason }}
        </li>
      </ul>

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
        class="recommendation-place-card__link"
      >
        장소 상세 보기
        <span aria-hidden="true">→</span>
      </RouterLink>
    </div>
  </article>
</template>