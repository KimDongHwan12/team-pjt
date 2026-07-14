<script setup>
import {
  computed,
  ref,
} from 'vue'

import DashboardCard from '../common/DashboardCard.vue'
import SectionHeader from '../common/SectionHeader.vue'
import PlaceImage from '../place/PlaceImage.vue'
import RatingSummary from '../rating/RatingSummary.vue'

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

const selectedDuration = ref(30)

const durations = [
  {
    value: 30,
    placeCount: 1,
  },
  {
    value: 60,
    placeCount: 2,
  },
  {
    value: 90,
    placeCount: 3,
  },
]

const currentDurationRule = computed(() => {
  return durations.find((duration) => {
    return (
      duration.value ===
      selectedDuration.value
    )
  })
})

const visiblePlaces = computed(() => {
  const placeCount =
    currentDurationRule.value
      ?.placeCount ?? 1

  return props.places.slice(
    0,
    placeCount,
  )
})
</script>

<template>
  <DashboardCard
    class="home-recommendation-panel"
    :padded="false"
    elevated
  >
    <div class="home-recommendation-panel__header">
      <SectionHeader
        eyebrow="TIME FIT COURSE"
        title="내 상황에 맞는 틈새 추천"
        description="30분, 60분, 90분의 여유 시간에 맞춰 코스를 확인하세요."
        :link-to="{
          name: 'recommend',
          query: {
            duration:
              String(selectedDuration),
          },
        }"
      />
    </div>

    <div
      class="home-duration-tabs"
      role="tablist"
      aria-label="추천 시간 선택"
    >
      <button
        v-for="duration in durations"
        :key="duration.value"
        type="button"
        role="tab"
        :aria-selected="
          selectedDuration ===
          duration.value
        "
        :class="{
          'home-duration-tabs__button--active':
            selectedDuration ===
            duration.value,
        }"
        @click="
          selectedDuration =
            duration.value
        "
      >
        {{ duration.value }}분
      </button>
    </div>

    <div
      v-if="isLoading"
      class="home-recommendation-loading"
    >
      <span
        v-for="index in 3"
        :key="index"
      ></span>
    </div>

    <div
      v-else-if="visiblePlaces.length"
      class="home-recommendation-list"
    >
      <RouterLink
        v-for="place in visiblePlaces"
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
        class="home-recommendation-item"
      >
        <div class="home-recommendation-item__image">
          <PlaceImage
            :src="place.imageUrl"
            :alt="`${place.title} 대표 이미지`"
          />
        </div>

        <div class="home-recommendation-item__content">
          <span>
            {{ place.typeLabel }}
          </span>

          <strong>{{ place.title }}</strong>

          <small>
            {{
              place.address ||
              '주소 정보 없음'
            }}
          </small>

          <RatingSummary
            :poi-id="place.id"
            compact
          />
        </div>

        <span
          class="home-recommendation-item__arrow"
          aria-hidden="true"
        >
          →
        </span>
      </RouterLink>
    </div>

    <RouterLink
      :to="{
        name: 'recommend',

        query: {
          duration:
            String(selectedDuration),
        },
      }"
      class="home-recommendation-panel__cta"
    >
      {{ selectedDuration }}분 코스 만들기

      <span aria-hidden="true">→</span>
    </RouterLink>
  </DashboardCard>
</template>