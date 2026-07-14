<script setup>
import PlaceImage from '../place/PlaceImage.vue'
import RatingSummary from '../rating/RatingSummary.vue'
import SectionHeader from '../common/SectionHeader.vue'

defineProps({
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
</script>

<template>
  <section class="home-featured-section">
    <SectionHeader
      eyebrow="FEATURED PLACES"
      title="서울의 틈새 장소"
      description="대표 이미지와 주소, 좌표 정보가 제공되는 장소를 골라 보여드립니다."
      link-to="/places"
      link-label="모두 보기"
    />

    <div
      v-if="isLoading"
      class="home-featured-grid"
    >
      <article
        v-for="index in 4"
        :key="index"
        class="home-featured-card home-featured-card--loading"
      >
        <span></span>
      </article>
    </div>

    <div
      v-else
      class="home-featured-grid"
    >
      <RouterLink
        v-for="place in places"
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
        class="home-featured-card"
      >
        <div class="home-featured-card__image">
          <PlaceImage
            :src="place.imageUrl"
            :alt="`${place.title} 대표 이미지`"
          />

          <span>
            {{ place.typeLabel }}
          </span>
        </div>

        <div class="home-featured-card__content">
          <h3>{{ place.title }}</h3>

          <p>
            {{
              place.address ||
              '주소 정보 없음'
            }}
          </p>

          <div class="home-featured-card__footer">
            <RatingSummary
              :poi-id="place.id"
              compact
            />

            <span aria-hidden="true">
              →
            </span>
          </div>
        </div>
      </RouterLink>
    </div>
  </section>
</template>