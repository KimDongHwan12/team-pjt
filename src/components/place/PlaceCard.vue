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
  <article class="place-dashboard-card">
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
      class="place-dashboard-card__link"
      :aria-label="`${place.title} 상세 정보 보기`"
    >
      <div class="place-dashboard-card__image">
        <PlaceImage
          :src="place.imageUrl"
          :alt="`${place.title} 대표 이미지`"
        />

        <div class="place-dashboard-card__badges">
          <span class="place-dashboard-card__category">
            {{ place.typeLabel }}
          </span>

          <span
            v-if="
              place.hasCoordinate &&
              place.isCoordinateInSeoul
            "
            class="place-dashboard-card__coordinate"
          >
            서울 좌표
          </span>
        </div>
      </div>

      <div class="place-dashboard-card__content">
        <header class="place-dashboard-card__header">
          <h2>{{ place.title }}</h2>

          <span
            class="place-dashboard-card__arrow"
            aria-hidden="true"
          >
            →
          </span>
        </header>

        <p class="place-dashboard-card__address">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
          >
            <path
              d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"
            />

            <circle
              cx="12"
              cy="10"
              r="2.5"
            />
          </svg>

          <span>
            {{
              place.address ||
              '주소 정보 없음'
            }}
          </span>
        </p>

        <RatingSummary
          :poi-id="place.id"
          compact
        />

        <footer class="place-dashboard-card__footer">
          <div class="place-dashboard-card__data-status">
            <span
              :class="{
                'place-dashboard-card__status--active':
                  Boolean(place.telephone),
              }"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
              >
                <path
                  d="M22 16.92v3a2 2 0 0 1-2.18 2 19.78 19.78 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.78 19.78 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.92Z"
                />
              </svg>

              전화
            </span>

            <span
              :class="{
                'place-dashboard-card__status--active':
                  place.hasCoordinate,
              }"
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

              좌표
            </span>
          </div>

          <span class="place-dashboard-card__detail">
            자세히 보기
          </span>
        </footer>
      </div>
    </RouterLink>
  </article>
</template>