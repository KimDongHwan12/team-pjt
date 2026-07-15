<script setup>
import {
  computed,
  onMounted,
  ref,
} from 'vue'

import {
  getCurrentLocation,
  getLocationErrorMessage,
  isGeolocationSupported,
} from '../../services/locationService'

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },

  autoRequest: {
    type: Boolean,
    default: false,
  },

  allowClear: {
    type: Boolean,
    default: true,
  },

  compact: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'request-start',
  'located',
  'error',
  'clear',
  'status-change',
])

const status = ref('idle')
const location = ref(null)
const errorMessage = ref('')

const isRequesting = computed(() => {
  return status.value ===
    'requesting'
})

const hasLocation = computed(() => {
  return (
    status.value === 'success' &&
    Boolean(location.value)
  )
})

const accuracyText = computed(() => {
  const accuracy = Number(
    location.value?.accuracy,
  )

  if (!Number.isFinite(accuracy)) {
    return ''
  }

  return `정확도 약 ${Math.round(
    accuracy,
  ).toLocaleString('ko-KR')}m`
})

const buttonLabel = computed(() => {
  if (isRequesting.value) {
    return '현재 위치 확인 중'
  }

  if (hasLocation.value) {
    return '현재 위치 다시 확인'
  }

  if (status.value === 'error') {
    return '현재 위치 다시 시도'
  }

  return '현재 위치 확인'
})

const changeStatus = (
  nextStatus,
) => {
  status.value = nextStatus

  emit(
    'status-change',
    nextStatus,
  )
}

const requestLocation = async () => {
  if (
    props.disabled ||
    isRequesting.value
  ) {
    return
  }

  errorMessage.value = ''

  changeStatus('requesting')

  emit('request-start')

  try {
    const nextLocation =
      await getCurrentLocation()

    location.value =
      nextLocation

    changeStatus('success')

    emit(
      'located',
      nextLocation,
    )
  } catch (error) {
    location.value = null

    errorMessage.value =
      getLocationErrorMessage(
        error,
      )

    changeStatus('error')

    emit('error', error)
  }
}

const clearLocation = () => {
  if (
    props.disabled ||
    isRequesting.value
  ) {
    return
  }

  location.value = null
  errorMessage.value = ''

  changeStatus('idle')

  emit('clear')
}

onMounted(() => {
  if (props.autoRequest) {
    requestLocation()
  }
})

defineExpose({
  requestLocation,
  clearLocation,
})
</script>

<template>
  <section
    class="current-location-control"
    :class="{
      'current-location-control--compact':
        compact,
    }"
    :aria-busy="isRequesting"
  >
    <div class="current-location-control__actions">
      <button
        type="button"
        class="current-location-control__request"
        :disabled="
          disabled ||
          isRequesting ||
          !isGeolocationSupported()
        "
        @click="requestLocation"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
        >
          <circle
            cx="12"
            cy="12"
            r="3"
          />

          <path d="M12 2v3" />
          <path d="M12 19v3" />
          <path d="M2 12h3" />
          <path d="M19 12h3" />

          <circle
            cx="12"
            cy="12"
            r="8"
          />
        </svg>

        <span>
          {{ buttonLabel }}
        </span>

        <span
          v-if="isRequesting"
          class="current-location-control__spinner"
          aria-hidden="true"
        ></span>
      </button>

      <button
        v-if="
          allowClear &&
          hasLocation
        "
        type="button"
        class="current-location-control__clear"
        :disabled="
          disabled ||
          isRequesting
        "
        aria-label="현재 위치 표시 해제"
        @click="clearLocation"
      >
        ×
      </button>
    </div>

    <div
      class="current-location-control__status"
      aria-live="polite"
    >
      <p
        v-if="hasLocation"
        class="current-location-control__success"
      >
        현재 위치를 확인했습니다.

        <span v-if="accuracyText">
          {{ accuracyText }}
        </span>
      </p>

      <p
        v-else-if="
          status === 'error'
        "
        class="current-location-control__error"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <p
        v-else-if="
          !isGeolocationSupported()
        "
        class="current-location-control__error"
      >
        현재 브라우저는 위치 기능을 지원하지 않습니다.
      </p>

      <p v-else-if="!compact">
        위치는 지도 이동과 거리 계산에만 사용하며
        브라우저 저장소에 저장하지 않습니다.
      </p>
    </div>
  </section>
</template>

<style scoped>
.current-location-control {
  min-width: 0;
  padding: 10px;
  border: 1px solid #dbeafe;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow:
    0 12px 30px rgba(15, 23, 42, 0.14);
  backdrop-filter: blur(10px);
}

.current-location-control__actions {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 7px;
}

.current-location-control__request {
  display: inline-flex;
  min-width: 0;
  min-height: 40px;
  padding: 0 12px;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #2563eb;
  border-radius: 10px;
  background: #2563eb;
  color: #ffffff;
  font-size: 0.64rem;
  font-weight: 850;
}

.current-location-control__request:hover:not(:disabled) {
  border-color: #1d4ed8;
  background: #1d4ed8;
}

.current-location-control__request:disabled {
  cursor: wait;
  opacity: 0.58;
}

.current-location-control__request svg {
  width: 17px;
  height: 17px;
  flex: 0 0 auto;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.current-location-control__clear {
  display: inline-flex;
  width: 40px;
  height: 40px;
  padding: 0;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
  color: #64748b;
  font-size: 1rem;
}

.current-location-control__clear:hover:not(:disabled) {
  border-color: #94a3b8;
  color: #0f172a;
}

.current-location-control__status {
  margin-top: 8px;
}

.current-location-control__status p {
  margin: 0;
  color: #64748b;
  font-size: 0.52rem;
  line-height: 1.5;
  word-break: keep-all;
}

.current-location-control__status span {
  display: block;
  margin-top: 2px;
}

.current-location-control__success {
  color: #047857 !important;
}

.current-location-control__error {
  color: #b91c1c !important;
}

.current-location-control__spinner {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
  border: 2px solid rgba(255, 255, 255, 0.45);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation:
    location-spinner 0.8s linear infinite;
}

.current-location-control--compact
  .current-location-control__status {
  margin-top: 6px;
}

@keyframes location-spinner {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 430px) {
  .current-location-control {
    padding: 8px;
  }

  .current-location-control__request {
    min-height: 42px;
    font-size: 0.7rem;
  }

  .current-location-control__clear {
    width: 42px;
    height: 42px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .current-location-control__spinner {
    animation: none;
  }
}
</style>