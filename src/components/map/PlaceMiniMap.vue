<script setup>
import {
  computed,
} from 'vue'

import KakaoMap from './KakaoMap.vue'

const props = defineProps({
  place: {
    type: Object,
    required: true,
  },

  height: {
    type: String,
    default: '350px',
  },
})

const toFiniteNumber = (
  value,
) => {
  const number = Number(value)

  return Number.isFinite(number)
    ? number
    : null
}

const coordinate = computed(() => {
  const latitude =
    toFiniteNumber(
      props.place.latitude ??
      props.place.mapy,
    )

  const longitude =
    toFiniteNumber(
      props.place.longitude ??
      props.place.mapx,
    )

  if (
    latitude === null ||
    longitude === null
  ) {
    return null
  }

  return {
    latitude,
    longitude,
  }
})

const marker = computed(() => {
  if (!coordinate.value) {
    return []
  }

  return [
    {
      id: String(
        props.place.id ??
        props.place.contentid ??
        'place',
      ),

      title: String(
        props.place.title ??
        '현재 장소',
      ),

      latitude:
        coordinate.value.latitude,

      longitude:
        coordinate.value.longitude,
    },
  ]
})

const addressText = computed(() => {
  const existingAddress =
    String(
      props.place.address ?? '',
    ).trim()

  if (existingAddress) {
    return existingAddress
  }

  return [
    props.place.addr1,
    props.place.addr2,
  ]
    .map((value) => {
      return String(
        value ?? '',
      ).trim()
    })
    .filter(Boolean)
    .join(' ')
})
</script>

<template>
  <section class="place-mini-map">
    <header class="place-mini-map__header">
      <div>
        <p>LOCATION MAP</p>
        <h2>지도에서 위치 확인</h2>
      </div>

      <span>
        Kakao Map
      </span>
    </header>

    <KakaoMap
      v-if="coordinate"
      :center="coordinate"
      :markers="marker"
      :level="4"
      :height="height"
      :show-current-location-control="
        false
      "
      aria-label="현재 장소 위치 지도"
    />

    <div
      v-else
      class="place-mini-map__empty"
    >
      <strong>
        지도 좌표가 없습니다.
      </strong>

      <p>
        이 장소에는 위도·경도 정보가
        제공되지 않았습니다.
      </p>
    </div>

    <footer
      v-if="addressText"
      class="place-mini-map__footer"
    >
      <strong>
        {{ place.title }}
      </strong>

      <p>
        {{ addressText }}
      </p>
    </footer>
  </section>
</template>

<style scoped>
.place-mini-map {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  background: #ffffff;
  box-shadow:
    0 14px 35px rgba(15, 23, 42, 0.08);
}

.place-mini-map__header {
  display: flex;
  min-width: 0;
  min-height: 78px;
  padding: 17px 19px;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid #e2e8f0;
}

.place-mini-map__header > div {
  min-width: 0;
}

.place-mini-map__header p {
  margin: 0 0 5px;
  color: #2563eb;
  font-size: 0.54rem;
  font-weight: 900;
  letter-spacing: 0.12em;
}

.place-mini-map__header h2 {
  margin: 0;
  color: #0f172a;
  font-size: 0.9rem;
  font-weight: 850;
}

.place-mini-map__header > span {
  display: inline-flex;
  min-height: 27px;
  padding: 0 9px;
  flex: 0 0 auto;
  align-items: center;
  border-radius: 999px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 0.49rem;
  font-weight: 850;
}

.place-mini-map :deep(
  .kakao-map__viewport
) {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.place-mini-map__footer {
  padding: 15px 18px;
  border-top: 1px solid #e2e8f0;
}

.place-mini-map__footer strong {
  display: block;
  color: #0f172a;
  font-size: 0.66rem;
  font-weight: 850;
  overflow-wrap: anywhere;
}

.place-mini-map__footer p {
  margin: 5px 0 0;
  color: #64748b;
  font-size: 0.55rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.place-mini-map__empty {
  display: flex;
  min-height: 260px;
  padding: 24px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  background: #f8fafc;
  text-align: center;
}

.place-mini-map__empty strong {
  color: #334155;
  font-size: 0.72rem;
}

.place-mini-map__empty p {
  margin: 7px 0 0;
  color: #64748b;
  font-size: 0.56rem;
  line-height: 1.55;
}
</style>