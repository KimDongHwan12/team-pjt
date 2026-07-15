<script setup>
import {
  computed,
} from 'vue'

import PlaceImage from '../place/PlaceImage.vue'
import RatingSummary from '../rating/RatingSummary.vue'

const props = defineProps({
  place: {
    type: Object,
    required: true,
  },

  isLast: {
    type: Boolean,
    default: false,
  },
})

const sequenceNumber = computed(() => {
  const value = Number(
    props.place.sequence,
  )

  return Number.isFinite(value)
    ? value
    : 1
})

const stayMinutes = computed(() => {
  const value = Number(
    props.place.recommendedStayMinutes,
  )

  return Number.isFinite(value)
    ? value
    : null
})

const distanceValue = computed(() => {
  if (sequenceNumber.value === 1) {
    const originDistance = Number(
      props.place.distanceFromOriginKm,
    )

    return Number.isFinite(originDistance)
      ? originDistance
      : null
  }

  const previousDistance = Number(
    props.place.distanceFromPreviousKm,
  )

  return Number.isFinite(previousDistance)
    ? previousDistance
    : null
})

const distanceTitle = computed(() => {
  return sequenceNumber.value === 1
    ? '출발지에서'
    : '이전 장소에서'
})

const formattedDistance = computed(() => {
  if (distanceValue.value === null) {
    return '거리 기준 없음'
  }

  if (distanceValue.value < 1) {
    return `${Math.round(
      distanceValue.value * 1000,
    ).toLocaleString('ko-KR')}m`
  }

  return `${distanceValue.value.toFixed(
    1,
  )}km`
})

const recommendationReasons = computed(() => {
  const reasons = Array.isArray(
    props.place.recommendationReasons,
  )
    ? props.place.recommendationReasons
    : []

  return reasons
    .map((reason) => {
      return String(reason).trim()
    })
    .filter(Boolean)
    .slice(0, 3)
})

const mapUrl = computed(() => {
  const latitude = Number(
    props.place.latitude,
  )

  const longitude = Number(
    props.place.longitude,
  )

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return ''
  }

  const query = encodeURIComponent(
    `${latitude},${longitude}`,
  )

  return (
    `https://www.google.com/maps/search/` +
    `?api=1&query=${query}`
  )
})

const detailRoute = computed(() => {
  return {
    name: 'place-detail',

    params: {
      id: props.place.id,
    },

    query: {
      category: props.place.typeKey,
    },
  }
})
</script>

<template>
  <article class="recommend-route-card">
    <div class="recommend-route-card__sequence">
      <span>
        {{ sequenceNumber }}
      </span>

      <small>
        {{
          sequenceNumber === 1
            ? 'START'
            : `STOP ${sequenceNumber}`
        }}
      </small>
    </div>

    <div class="recommend-route-card__image">
      <PlaceImage
        :src="place.imageUrl"
        :alt="`${place.title} 대표 이미지`"
      />

      <span class="recommend-route-card__category">
        {{ place.typeLabel }}
      </span>
    </div>

    <div class="recommend-route-card__content">
      <header class="recommend-route-card__header">
        <div>
          <p>
            {{
              sequenceNumber === 1
                ? '첫 번째 추천 장소'
                : `${sequenceNumber}번째 추천 장소`
            }}
          </p>

          <h3>{{ place.title }}</h3>
        </div>

        <RatingSummary
          :poi-id="String(place.id)"
          compact
        />
      </header>

      <p class="recommend-route-card__address">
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

      <dl class="recommend-route-card__metrics">
        <div>
          <dt>추천 체류</dt>

          <dd>
            {{
              stayMinutes !== null
                ? `${stayMinutes}분`
                : '정보 없음'
            }}
          </dd>
        </div>

        <div>
          <dt>{{ distanceTitle }}</dt>

          <dd>
            {{ formattedDistance }}
          </dd>
        </div>

        <div>
          <dt>장소 분류</dt>

          <dd>
            {{ place.typeLabel }}
          </dd>
        </div>
      </dl>

      <div
        v-if="recommendationReasons.length"
        class="recommend-route-card__reasons"
      >
        <strong>추천 이유</strong>

        <div>
          <span
            v-for="reason in recommendationReasons"
            :key="reason"
          >
            {{ reason }}
          </span>
        </div>
      </div>

      <div
        v-else
        class="recommend-route-card__reasons"
      >
        <strong>추천 이유</strong>

        <div>
          <span>
            현재 조건에 맞는 서울 장소
          </span>
        </div>
      </div>

      <footer class="recommend-route-card__footer">
        <p>
          거리와 체류 시간은 추천 규칙에 따른
          참고값이며 실제 이동시간이 아닙니다.
        </p>

        <div class="recommend-route-card__actions">
          <a
            v-if="mapUrl"
            :href="mapUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="recommend-route-card__map-link"
          >
            지도 확인
          </a>

          <RouterLink
            :to="detailRoute"
            class="recommend-route-card__detail-link"
          >
            장소 상세

            <span aria-hidden="true">
              →
            </span>
          </RouterLink>
        </div>
      </footer>
    </div>

    <div
      v-if="!isLast"
      class="recommend-route-card__connector"
      aria-hidden="true"
    >
      <span></span>

      <small>다음 장소</small>

      <span></span>
    </div>
  </article>
</template>