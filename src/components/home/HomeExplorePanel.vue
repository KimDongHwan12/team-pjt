<script setup>
import {
  computed,
} from 'vue'

import DashboardCard from '../common/DashboardCard.vue'
import SectionHeader from '../common/SectionHeader.vue'

const props = defineProps({
  places: {
    type: Array,
    default() {
      return []
    },
  },

  isLoading: {
    type: Boolean,
    default: false,
  },
})

const SEOUL_BOUNDS = Object.freeze({
  minLongitude: 126.7,
  maxLongitude: 127.3,
  minLatitude: 37.4,
  maxLatitude: 37.75,
})

const clamp = (value, min, max) => {
  return Math.min(
    Math.max(value, min),
    max,
  )
}

const positionedPlaces = computed(() => {
  return props.places
    .filter((place) => {
      return (
        Number.isFinite(place.longitude) &&
        Number.isFinite(place.latitude)
      )
    })
    .slice(0, 18)
    .map((place, index) => {
      const longitudeRatio =
        (
          place.longitude -
          SEOUL_BOUNDS.minLongitude
        ) /
        (
          SEOUL_BOUNDS.maxLongitude -
          SEOUL_BOUNDS.minLongitude
        )

      const latitudeRatio =
        (
          SEOUL_BOUNDS.maxLatitude -
          place.latitude
        ) /
        (
          SEOUL_BOUNDS.maxLatitude -
          SEOUL_BOUNDS.minLatitude
        )

      return {
        ...place,

        markerStyle: {
          left:
            `${clamp(
              longitudeRatio * 100,
              5,
              95,
            )}%`,

          top:
            `${clamp(
              latitudeRatio * 100,
              7,
              93,
            )}%`,
        },

        markerClass:
          `seoul-data-marker--${
            (index % 5) + 1
          }`,
      }
    })
})
</script>

<template>
  <DashboardCard
    class="home-explore-panel"
    :padded="false"
    elevated
  >
    <div class="home-explore-panel__header">
      <SectionHeader
        eyebrow="SEOUL DATA VIEW"
        title="서울 장소 탐색"
        description="좌표가 제공된 서울 관광 데이터의 분포를 미리 확인합니다."
        link-to="/places"
        link-label="전체 장소"
      />
    </div>

    <div
      v-if="isLoading"
      class="home-explore-panel__loading"
    >
      <span></span>

      <p>
        서울 장소 데이터를 불러오는 중입니다.
      </p>
    </div>

    <div
      v-else
      class="seoul-data-map"
    >
      <div
        class="seoul-data-map__grid"
        aria-hidden="true"
      ></div>

      <div
        class="seoul-data-map__river"
        aria-hidden="true"
      ></div>

      <RouterLink
        v-for="place in positionedPlaces"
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
        class="seoul-data-marker"
        :class="place.markerClass"
        :style="place.markerStyle"
        :aria-label="`${place.title} 상세 보기`"
        :title="place.title"
      >
        <span></span>
      </RouterLink>

      <div class="seoul-data-map__center">
        <span aria-hidden="true"></span>

        <small>서울 중심 기준</small>
      </div>

      <div class="seoul-data-map__caption">
        <strong>
          좌표 분포 미리보기
        </strong>

        <span>
          실제 지도나 이동 경로가 아닙니다.
        </span>
      </div>

      <RouterLink
        to="/places"
        class="seoul-data-map__button"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <path
            d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3-6-3Z"
          />

          <path d="M9 3v15" />
          <path d="M15 6v15" />
        </svg>

        장소 목록 열기
      </RouterLink>
    </div>
  </DashboardCard>
</template>