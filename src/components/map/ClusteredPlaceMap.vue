<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import KakaoMap from './KakaoMap.vue'

const props = defineProps({
  places: {
    type: Array,
    default: () => [],
  },

  selectedPlaceId: {
    type: [
      String,
      Number,
    ],

    default: '',
  },

  center: {
    type: Object,

    default: () => ({
      latitude: 37.5665,
      longitude: 126.978,
    }),
  },

  level: {
    type: Number,
    default: 8,
  },

  height: {
    type: String,
    default: '620px',
  },

  showCurrentLocationControl: {
    type: Boolean,
    default: true,
  },

  fitOnLoad: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits([
  'ready',
  'error',
  'select',
  'location-found',
  'location-error',
])

const baseMap = ref(null)

let mapsNamespace = null
let mapInstance = null
let clusterer = null
let markerEntries = []

const markerImageCache =
  new Map()

const normalizedSelectedId =
  computed(() => {
    return String(
      props.selectedPlaceId ??
        '',
    )
  })

const getMarkerImage = (
  color,
  selected,
) => {
  const normalizedColor =
    String(
      color ?? '#2563eb',
    )

  const cacheKey = [
    normalizedColor,
    selected
      ? 'selected'
      : 'default',
  ].join(':')

  if (
    markerImageCache.has(
      cacheKey,
    )
  ) {
    return markerImageCache.get(
      cacheKey,
    )
  }

  const size = selected
    ? 42
    : 32

  const center = size / 2

  const svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${size}"
      height="${size}"
      viewBox="0 0 ${size} ${size}"
    >
      <circle
        cx="${center}"
        cy="${center}"
        r="${center - 2}"
        fill="#ffffff"
        stroke="${normalizedColor}"
        stroke-width="${selected ? 4 : 3}"
      />

      <circle
        cx="${center}"
        cy="${center}"
        r="${selected ? 9 : 7}"
        fill="${normalizedColor}"
      />

      ${
        selected
          ? `
            <circle
              cx="${center - 3}"
              cy="${center - 3}"
              r="2.2"
              fill="rgba(255,255,255,0.8)"
            />
          `
          : ''
      }
    </svg>
  `

  const imageUrl =
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
      svg,
    )}`

  const markerImage =
    new mapsNamespace.MarkerImage(
      imageUrl,

      new mapsNamespace.Size(
        size,
        size,
      ),

      {
        offset:
          new mapsNamespace.Point(
            center,
            center,
          ),
      },
    )

  markerImageCache.set(
    cacheKey,
    markerImage,
  )

  return markerImage
}

const clearMarkers = () => {
  if (
    clusterer &&
    typeof clusterer.clear ===
      'function'
  ) {
    clusterer.clear()
  }

  markerEntries.forEach(
    ({
      marker,
      clickHandler,
    }) => {
      if (
        mapsNamespace &&
        marker &&
        clickHandler
      ) {
        mapsNamespace.event
          .removeListener(
            marker,
            'click',
            clickHandler,
          )
      }

      marker?.setMap(null)
    },
  )

  markerEntries = []
}

const createClusterer = () => {
  if (
    !mapInstance ||
    !mapsNamespace ||
    typeof mapsNamespace
      .MarkerClusterer !==
      'function'
  ) {
    clusterer = null
    return
  }

  clusterer =
    new mapsNamespace
      .MarkerClusterer({
        map: mapInstance,

        averageCenter: true,

        minLevel: 6,

        disableClickZoom: false,

        styles: [
          {
            width: '44px',
            height: '44px',
            background:
              'rgba(37, 99, 235, 0.92)',
            border:
              '3px solid rgba(255,255,255,0.95)',
            borderRadius: '50%',
            color: '#ffffff',
            textAlign: 'center',
            fontWeight: '800',
            fontSize: '12px',
            lineHeight: '38px',
            boxShadow:
              '0 8px 18px rgba(15,23,42,0.22)',
          },
        ],
      })
}

const renderMarkers = () => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return
  }

  clearMarkers()

  if (!clusterer) {
    createClusterer()
  }

  const markers = props.places.map(
    (place) => {
      const isSelected =
        String(place.id) ===
        normalizedSelectedId.value

      const marker =
        new mapsNamespace.Marker({
          position:
            new mapsNamespace.LatLng(
              place.latitude,
              place.longitude,
            ),

          title:
            place.title,

          image:
            getMarkerImage(
              place.color,
              isSelected,
            ),

          zIndex:
            isSelected
              ? 20
              : 1,
        })

      const clickHandler = () => {
        emit(
          'select',
          place,
        )
      }

      mapsNamespace.event
        .addListener(
          marker,
          'click',
          clickHandler,
        )

      markerEntries.push({
        marker,
        place,
        clickHandler,
      })

      return marker
    },
  )

  if (clusterer) {
    clusterer.addMarkers(
      markers,
    )
  } else {
    markers.forEach((marker) => {
      marker.setMap(
        mapInstance,
      )
    })
  }
}

const updateSelectedMarker = () => {
  if (!mapsNamespace) {
    return
  }

  markerEntries.forEach(
    ({
      marker,
      place,
    }) => {
      const isSelected =
        String(place.id) ===
        normalizedSelectedId.value

      marker.setImage(
        getMarkerImage(
          place.color,
          isSelected,
        ),
      )

      marker.setZIndex(
        isSelected
          ? 20
          : 1,
      )
    },
  )
}

const fitToPlaces = () => {
  if (
    !mapInstance ||
    !mapsNamespace ||
    !props.places.length
  ) {
    return
  }

  if (
    props.places.length === 1
  ) {
    focusPlace(
      props.places[0].id,
    )

    return
  }

  const bounds =
    new mapsNamespace
      .LatLngBounds()

  props.places.forEach(
    (place) => {
      bounds.extend(
        new mapsNamespace.LatLng(
          place.latitude,
          place.longitude,
        ),
      )
    },
  )

  mapInstance.setBounds(
    bounds,
  )
}

const focusPlace = (
  placeId,
  {
    level = 4,
  } = {},
) => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return false
  }

  const normalizedId =
    String(placeId ?? '')

  const entry =
    markerEntries.find(
      ({ place }) => {
        return (
          String(place.id) ===
          normalizedId
        )
      },
    )

  if (!entry) {
    return false
  }

  const position =
    new mapsNamespace.LatLng(
      entry.place.latitude,
      entry.place.longitude,
    )

  mapInstance.panTo(position)

  if (
    mapInstance.getLevel() >
    level
  ) {
    mapInstance.setLevel(
      level,
      {
        animate: true,
      },
    )
  }

  return true
}

const handleMapReady = async (
  map,
) => {
  mapInstance = map
  mapsNamespace =
    window.kakao?.maps ?? null

  if (!mapsNamespace) {
    emit(
      'error',
      new Error(
        '카카오 지도 객체를 찾을 수 없습니다.',
      ),
    )

    return
  }

  createClusterer()
  renderMarkers()

  await nextTick()

  if (
    props.fitOnLoad &&
    props.places.length
  ) {
    fitToPlaces()
  }

  emit('ready', map)
}

watch(
  () => props.places,
  async () => {
    renderMarkers()

    await nextTick()

    if (
      props.fitOnLoad &&
      props.places.length
    ) {
      fitToPlaces()
    }
  },
  {
    deep: true,
  },
)

watch(
  normalizedSelectedId,
  () => {
    updateSelectedMarker()
  },
)

onBeforeUnmount(() => {
  clearMarkers()

  clusterer = null
  mapInstance = null
  mapsNamespace = null

  markerImageCache.clear()
})

defineExpose({
  focusPlace,
  fitToPlaces,
  getMap: () => mapInstance,
})
</script>

<template>
  <section class="clustered-place-map">
    <KakaoMap
      ref="baseMap"
      :center="center"
      :level="level"
      :height="height"
      :markers="[]"
      :show-current-location-control="
        showCurrentLocationControl
      "
      aria-label="서울 장소 마커와 현재 위치를 표시하는 지도"
      @ready="handleMapReady"
      @error="
        emit('error', $event)
      "
      @location-found="
        emit(
          'location-found',
          $event,
        )
      "
      @location-error="
        emit(
          'location-error',
          $event,
        )
      "
    />

    <ul
      v-if="places.length"
      class="sr-only"
      aria-label="지도 장소 목록"
    >
      <li
        v-for="place in places"
        :key="place.id"
      >
        {{ place.categoryLabel }}
        {{ place.title }}
        {{ place.address }}
      </li>
    </ul>
  </section>
</template>

<style scoped>
.clustered-place-map {
  min-width: 0;
}
</style>