<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'

import CurrentLocationButton from './CurrentLocationButton.vue'

import {
  loadKakaoMaps,
} from '../../services/kakaoMapLoader'

const SEOUL_DEFAULT_CENTER =
  Object.freeze({
    latitude: 37.5665,
    longitude: 126.978,
  })

const props = defineProps({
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
    default: '460px',
  },

  markers: {
    type: Array,
    default: () => [],
  },

  currentLocation: {
    type: Object,
    default: null,
  },

  showCurrentLocationControl: {
    type: Boolean,
    default: true,
  },

  showZoomControl: {
    type: Boolean,
    default: true,
  },

  draggable: {
    type: Boolean,
    default: true,
  },

  zoomable: {
    type: Boolean,
    default: true,
  },

  ariaLabel: {
    type: String,
    default:
      '서울 장소와 현재 위치를 표시하는 카카오 지도',
  },
})

const emit = defineEmits([
  'ready',
  'error',
  'marker-click',
  'center-changed',
  'location-found',
  'location-error',
  'update:currentLocation',
])

const mapContainer = ref(null)

const isLoading = ref(true)
const isReady = ref(false)
const loadError = ref('')

const internalCurrentLocation =
  ref(null)

let mapsNamespace = null
let mapInstance = null
let zoomControl = null
let resizeObserver = null

let placeMarkerEntries = []
let currentLocationMarker = null
let currentAccuracyCircle = null

let dragEndHandler = null

const toFiniteNumber = (
  value,
) => {
  const number = Number(value)

  return Number.isFinite(number)
    ? number
    : null
}

const normalizeCoordinate = (
  source,
) => {
  if (!source) {
    return null
  }

  const latitude =
    toFiniteNumber(
      source.latitude ??
      source.lat,
    )

  const longitude =
    toFiniteNumber(
      source.longitude ??
      source.lng,
    )

  if (
    latitude === null ||
    longitude === null
  ) {
    return null
  }

  return {
    ...source,
    latitude,
    longitude,
  }
}

const resolvedCenter = computed(() => {
  return (
    normalizeCoordinate(
      props.center,
    ) ?? {
      ...SEOUL_DEFAULT_CENTER,
    }
  )
})

const resolvedCurrentLocation =
  computed(() => {
    return (
      normalizeCoordinate(
        props.currentLocation,
      ) ??
      normalizeCoordinate(
        internalCurrentLocation.value,
      )
    )
  })

const normalizedMarkers = computed(() => {
  return props.markers
    .map((marker, index) => {
      const coordinate =
        normalizeCoordinate(
          marker,
        )

      if (!coordinate) {
        return null
      }

      return {
        ...marker,

        id: String(
          marker.id ??
          `map-marker-${index}`,
        ),

        title: String(
          marker.title ??
          '서울 장소',
        ),

        latitude:
          coordinate.latitude,

        longitude:
          coordinate.longitude,
      }
    })
    .filter(Boolean)
})

const mapContainerStyle = computed(() => {
  return {
    height: props.height,
  }
})

const createLatLng = (
  coordinate,
) => {
  return new mapsNamespace.LatLng(
    coordinate.latitude,
    coordinate.longitude,
  )
}

const clearPlaceMarkers = () => {
  if (!mapsNamespace) {
    placeMarkerEntries = []
    return
  }

  placeMarkerEntries.forEach(
    ({
      marker,
      clickHandler,
    }) => {
      if (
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

  placeMarkerEntries = []
}

const clearCurrentLocationOverlay =
  () => {
    currentLocationMarker
      ?.setMap(null)

    currentAccuracyCircle
      ?.setMap(null)

    currentLocationMarker = null
    currentAccuracyCircle = null
  }

const createCurrentLocationImage =
  () => {
    const svg = `
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="34"
        height="34"
        viewBox="0 0 34 34"
      >
        <circle
          cx="17"
          cy="17"
          r="15"
          fill="#ffffff"
          stroke="#2563eb"
          stroke-width="2"
        />
        <circle
          cx="17"
          cy="17"
          r="8"
          fill="#2563eb"
        />
        <circle
          cx="14"
          cy="14"
          r="2.5"
          fill="#93c5fd"
        />
      </svg>
    `

    const imageUrl =
      `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        svg,
      )}`

    return new mapsNamespace
      .MarkerImage(
        imageUrl,

        new mapsNamespace.Size(
          34,
          34,
        ),

        {
          offset:
            new mapsNamespace.Point(
              17,
              17,
            ),
        },
      )
  }

const renderPlaceMarkers = () => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return
  }

  clearPlaceMarkers()

  normalizedMarkers.value.forEach(
    (markerData) => {
      const marker =
        new mapsNamespace.Marker({
          map: mapInstance,

          position:
            createLatLng(
              markerData,
            ),

          title:
            markerData.title,
        })

      const clickHandler = () => {
        emit(
          'marker-click',
          markerData,
        )
      }

      mapsNamespace.event
        .addListener(
          marker,
          'click',
          clickHandler,
        )

      placeMarkerEntries.push({
        marker,
        clickHandler,
        data: markerData,
      })
    },
  )
}

const renderCurrentLocation = () => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return
  }

  clearCurrentLocationOverlay()

  const location =
    resolvedCurrentLocation.value

  if (!location) {
    return
  }

  const position =
    createLatLng(location)

  currentLocationMarker =
    new mapsNamespace.Marker({
      map: mapInstance,
      position,
      title: '현재 위치',
      image:
        createCurrentLocationImage(),
      zIndex: 20,
    })

  const accuracy = Number(
    location.accuracy,
  )

  if (
    Number.isFinite(accuracy) &&
    accuracy > 0
  ) {
    currentAccuracyCircle =
      new mapsNamespace.Circle({
        map: mapInstance,
        center: position,

        radius: Math.min(
          accuracy,
          5000,
        ),

        strokeWeight: 1,
        strokeColor: '#2563eb',
        strokeOpacity: 0.55,
        strokeStyle: 'solid',

        fillColor: '#60a5fa',
        fillOpacity: 0.13,

        zIndex: 10,
      })
  }
}

const setMapCenter = (
  coordinate,
  {
    pan = false,
  } = {},
) => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return
  }

  const normalized =
    normalizeCoordinate(
      coordinate,
    )

  if (!normalized) {
    return
  }

  const position =
    createLatLng(normalized)

  if (pan) {
    mapInstance.panTo(position)
    return
  }

  mapInstance.setCenter(
    position,
  )
}

const relayout = () => {
  if (!mapInstance) {
    return
  }

  const center =
    mapInstance.getCenter()

  mapInstance.relayout()
  mapInstance.setCenter(center)
}

const fitToMarkers = () => {
  if (
    !mapInstance ||
    !mapsNamespace
  ) {
    return
  }

  const coordinates = [
    ...normalizedMarkers.value,

    ...(resolvedCurrentLocation.value
      ? [
          resolvedCurrentLocation
            .value,
        ]
      : []),
  ]

  if (!coordinates.length) {
    return
  }

  if (coordinates.length === 1) {
    setMapCenter(
      coordinates[0],
      {
        pan: true,
      },
    )

    return
  }

  const bounds =
    new mapsNamespace
      .LatLngBounds()

  coordinates.forEach(
    (coordinate) => {
      bounds.extend(
        createLatLng(
          coordinate,
        ),
      )
    },
  )

  mapInstance.setBounds(
    bounds,
    60,
    60,
    60,
    60,
  )
}

const handleLocationFound = (
  location,
) => {
  internalCurrentLocation.value =
    location

  emit(
    'update:currentLocation',
    location,
  )

  emit(
    'location-found',
    location,
  )

  renderCurrentLocation()

  setMapCenter(
    location,
    {
      pan: true,
    },
  )

  if (
    mapInstance &&
    mapInstance.getLevel() > 5
  ) {
    mapInstance.setLevel(5)
  }
}

const handleLocationError = (
  error,
) => {
  emit(
    'location-error',
    error,
  )
}

const handleLocationClear = () => {
  internalCurrentLocation.value =
    null

  emit(
    'update:currentLocation',
    null,
  )

  clearCurrentLocationOverlay()
}

const initializeMap = async () => {
  isLoading.value = true
  isReady.value = false
  loadError.value = ''

  try {
    mapsNamespace =
      await loadKakaoMaps()

    if (!mapContainer.value) {
      throw new Error(
        '지도를 표시할 HTML 요소를 찾을 수 없습니다.',
      )
    }

    mapInstance =
      new mapsNamespace.Map(
        mapContainer.value,

        {
          center:
            createLatLng(
              resolvedCenter.value,
            ),

          level:
            props.level,
        },
      )

    mapInstance.setDraggable(
      props.draggable,
    )

    mapInstance.setZoomable(
      props.zoomable,
    )

    if (
      props.showZoomControl
    ) {
      zoomControl =
        new mapsNamespace
          .ZoomControl()

      mapInstance.addControl(
        zoomControl,

        mapsNamespace
          .ControlPosition
          .RIGHT,
      )
    }

    dragEndHandler = () => {
      const center =
        mapInstance.getCenter()

      emit(
        'center-changed',
        {
          latitude:
            center.getLat(),

          longitude:
            center.getLng(),
        },
      )
    }

    mapsNamespace.event
      .addListener(
        mapInstance,
        'dragend',
        dragEndHandler,
      )

    renderPlaceMarkers()
    renderCurrentLocation()

    if (
      typeof ResizeObserver !==
      'undefined'
    ) {
      resizeObserver =
        new ResizeObserver(
          () => {
            relayout()
          },
        )

      resizeObserver.observe(
        mapContainer.value,
      )
    }

    isReady.value = true

    emit(
      'ready',
      mapInstance,
    )
  } catch (error) {
    console.error(
      '카카오 지도를 초기화하지 못했습니다.',
      error,
    )

    loadError.value =
      error instanceof Error
        ? error.message
        : '카카오 지도를 초기화하지 못했습니다.'

    emit('error', error)
  } finally {
    isLoading.value = false
  }
}

watch(
  resolvedCenter,
  (center) => {
    if (!isReady.value) {
      return
    }

    setMapCenter(center)
  },
  {
    deep: true,
  },
)

watch(
  () => props.level,
  (level) => {
    if (
      !mapInstance ||
      !Number.isFinite(level)
    ) {
      return
    }

    mapInstance.setLevel(level)
  },
)

watch(
  () => props.draggable,
  (draggable) => {
    mapInstance?.setDraggable(
      draggable,
    )
  },
)

watch(
  () => props.zoomable,
  (zoomable) => {
    mapInstance?.setZoomable(
      zoomable,
    )
  },
)

watch(
  normalizedMarkers,
  () => {
    renderPlaceMarkers()
  },
  {
    deep: true,
  },
)

watch(
  resolvedCurrentLocation,
  () => {
    renderCurrentLocation()
  },
  {
    deep: true,
  },
)

onMounted(() => {
  initializeMap()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()

  if (
    mapsNamespace &&
    mapInstance &&
    dragEndHandler
  ) {
    mapsNamespace.event
      .removeListener(
        mapInstance,
        'dragend',
        dragEndHandler,
      )
  }

  clearPlaceMarkers()
  clearCurrentLocationOverlay()

  zoomControl = null
  mapInstance = null
  mapsNamespace = null
  dragEndHandler = null
})

defineExpose({
  getMap: () => mapInstance,
  relayout,
  setCenter: setMapCenter,
  fitToMarkers,
})
</script>

<template>
  <section class="kakao-map">
    <div
      class="kakao-map__viewport"
      :style="mapContainerStyle"
    >
      <div
        ref="mapContainer"
        class="kakao-map__container"
        role="region"
        :aria-label="ariaLabel"
      ></div>

      <div
        v-if="isLoading"
        class="kakao-map__state"
        role="status"
      >
        <span
          class="kakao-map__spinner"
          aria-hidden="true"
        ></span>

        <strong>
          카카오 지도를 불러오는 중입니다.
        </strong>

        <p>
          지도 SDK와 타일을 준비하고 있습니다.
        </p>
      </div>

      <div
        v-else-if="loadError"
        class="kakao-map__state kakao-map__state--error"
        role="alert"
      >
        <strong>
          지도를 표시하지 못했습니다.
        </strong>

        <p>{{ loadError }}</p>

        <button
          type="button"
          @click="initializeMap"
        >
          지도 다시 불러오기
        </button>
      </div>

      <CurrentLocationButton
        v-if="
          showCurrentLocationControl &&
          isReady
        "
        class="kakao-map__location-control"
        compact
        @located="
          handleLocationFound
        "
        @error="
          handleLocationError
        "
        @clear="
          handleLocationClear
        "
      />
    </div>

    <ul
      v-if="normalizedMarkers.length"
      class="sr-only"
      aria-label="지도에 표시된 장소"
    >
      <li
        v-for="marker in normalizedMarkers"
        :key="marker.id"
      >
        {{ marker.title }}
      </li>
    </ul>
  </section>
</template>

<style scoped>
.kakao-map {
  min-width: 0;
}

.kakao-map__viewport {
  position: relative;
  min-width: 0;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid #dbeafe;
  border-radius: 18px;
  background: #e8eef6;
  box-shadow:
    0 18px 45px rgba(15, 23, 42, 0.12);
}

.kakao-map__container {
  width: 100%;
  height: 100%;
  min-height: inherit;
}

.kakao-map__state {
  position: absolute;
  z-index: 30;
  inset: 0;
  display: flex;
  padding: 30px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  background:
    linear-gradient(
      135deg,
      rgba(248, 251, 255, 0.97),
      rgba(239, 246, 255, 0.97)
    );
  color: #0f172a;
  text-align: center;
}

.kakao-map__state strong {
  margin-top: 12px;
  font-size: 0.86rem;
  font-weight: 850;
}

.kakao-map__state p {
  max-width: 500px;
  margin: 7px 0 0;
  color: #64748b;
  font-size: 0.63rem;
  line-height: 1.6;
  word-break: keep-all;
}

.kakao-map__state button {
  min-height: 40px;
  margin-top: 17px;
  padding: 0 14px;
  border: 1px solid #2563eb;
  border-radius: 10px;
  background: #2563eb;
  color: #ffffff;
  font-size: 0.62rem;
  font-weight: 850;
}

.kakao-map__state--error {
  background:
    linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.98),
      rgba(255, 247, 247, 0.98)
    );
}

.kakao-map__state--error strong {
  color: #991b1b;
}

.kakao-map__spinner {
  width: 34px;
  height: 34px;
  border: 4px solid #bfdbfe;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation:
    kakao-map-spinner 0.9s linear infinite;
}

.kakao-map__location-control {
  position: absolute;
  z-index: 20;
  top: 14px;
  left: 14px;
  width: min(290px, calc(100% - 72px));
}

@keyframes kakao-map-spinner {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .kakao-map__viewport {
    min-height: 420px;
    border-radius: 15px;
  }

  .kakao-map__location-control {
    top: 10px;
    left: 10px;
    width: calc(100% - 64px);
  }
}

@media (max-width: 430px) {
  .kakao-map__viewport {
    min-height: 390px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kakao-map__spinner {
    animation: none;
  }
}
</style>