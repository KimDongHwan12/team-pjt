export const LOCATION_ERROR_CODES =
  Object.freeze({
    NOT_SUPPORTED:
      'NOT_SUPPORTED',

    PERMISSION_DENIED:
      'PERMISSION_DENIED',

    POSITION_UNAVAILABLE:
      'POSITION_UNAVAILABLE',

    TIMEOUT:
      'TIMEOUT',

    UNKNOWN:
      'UNKNOWN',
  })

export const DEFAULT_LOCATION_OPTIONS =
  Object.freeze({
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 30000,
  })

export class LocationServiceError
  extends Error {
  constructor(
    code,
    message,
    cause,
  ) {
    super(message)

    this.name =
      'LocationServiceError'

    this.code = code

    if (cause) {
      this.cause = cause
    }
  }
}

export const isGeolocationSupported =
  () => {
    return Boolean(
      typeof navigator !==
        'undefined' &&
      navigator.geolocation,
    )
  }

const normalizeNumber = (
  value,
) => {
  const number = Number(value)

  return Number.isFinite(number)
    ? number
    : null
}

const normalizePosition = (
  position,
) => {
  return {
    latitude:
      Number(
        position.coords.latitude,
      ),

    longitude:
      Number(
        position.coords.longitude,
      ),

    accuracy:
      normalizeNumber(
        position.coords.accuracy,
      ),

    altitude:
      normalizeNumber(
        position.coords.altitude,
      ),

    altitudeAccuracy:
      normalizeNumber(
        position.coords
          .altitudeAccuracy,
      ),

    heading:
      normalizeNumber(
        position.coords.heading,
      ),

    speed:
      normalizeNumber(
        position.coords.speed,
      ),

    timestamp:
      Number(
        position.timestamp ??
        Date.now(),
      ),
  }
}

const createPositionError = (
  error,
) => {
  const errorCode =
    Number(error?.code)

  if (errorCode === 1) {
    return new LocationServiceError(
      LOCATION_ERROR_CODES
        .PERMISSION_DENIED,

      '현재 위치 권한이 거부되었습니다. 브라우저의 위치 권한을 허용해 주세요.',

      error,
    )
  }

  if (errorCode === 2) {
    return new LocationServiceError(
      LOCATION_ERROR_CODES
        .POSITION_UNAVAILABLE,

      '현재 위치 정보를 확인할 수 없습니다. GPS 또는 네트워크 상태를 확인해 주세요.',

      error,
    )
  }

  if (errorCode === 3) {
    return new LocationServiceError(
      LOCATION_ERROR_CODES.TIMEOUT,

      '현재 위치 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.',

      error,
    )
  }

  return new LocationServiceError(
    LOCATION_ERROR_CODES.UNKNOWN,

    '현재 위치를 확인하지 못했습니다.',

    error,
  )
}

const mergeLocationOptions = (
  options,
) => {
  return {
    ...DEFAULT_LOCATION_OPTIONS,
    ...options,
  }
}

export const getCurrentLocation = (
  options = {},
) => {
  if (
    !isGeolocationSupported()
  ) {
    return Promise.reject(
      new LocationServiceError(
        LOCATION_ERROR_CODES
          .NOT_SUPPORTED,

        '이 브라우저는 현재 위치 기능을 지원하지 않습니다.',
      ),
    )
  }

  return new Promise(
    (resolve, reject) => {
      navigator.geolocation
        .getCurrentPosition(
          (position) => {
            resolve(
              normalizePosition(
                position,
              ),
            )
          },

          (error) => {
            reject(
              createPositionError(
                error,
              ),
            )
          },

          mergeLocationOptions(
            options,
          ),
        )
    },
  )
}

export const watchCurrentLocation = ({
  onSuccess,
  onError,
  options = {},
} = {}) => {
  if (
    !isGeolocationSupported()
  ) {
    throw new LocationServiceError(
      LOCATION_ERROR_CODES
        .NOT_SUPPORTED,

      '이 브라우저는 현재 위치 기능을 지원하지 않습니다.',
    )
  }

  return navigator.geolocation
    .watchPosition(
      (position) => {
        onSuccess?.(
          normalizePosition(
            position,
          ),
        )
      },

      (error) => {
        onError?.(
          createPositionError(
            error,
          ),
        )
      },

      mergeLocationOptions(
        options,
      ),
    )
}

export const clearLocationWatch = (
  watchId,
) => {
  if (
    !isGeolocationSupported() ||
    !Number.isInteger(watchId)
  ) {
    return
  }

  navigator.geolocation
    .clearWatch(watchId)
}

export const getLocationPermissionState =
  async () => {
    if (
      typeof navigator ===
        'undefined' ||
      !navigator.permissions
        ?.query
    ) {
      return 'unsupported'
    }

    try {
      const permissionStatus =
        await navigator.permissions
          .query({
            name: 'geolocation',
          })

      return permissionStatus.state
    } catch {
      return 'unknown'
    }
  }

export const getLocationErrorMessage =
  (error) => {
    if (
      error instanceof
      LocationServiceError
    ) {
      return error.message
    }

    return error instanceof Error
      ? error.message
      : '현재 위치를 확인하지 못했습니다.'
  }