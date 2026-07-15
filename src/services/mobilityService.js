const MOBILITY_FUNCTION_URL =
  '/.netlify/functions/kakao-directions'

const DEFAULT_REQUEST_TIMEOUT_MS =
  20000

export const ROUTE_MODES =
  Object.freeze([
    {
      key: 'car',
      label: '자동차',
      internalRouting: true,
    },

    {
      key: 'walking',
      label: '도보',
      internalRouting: false,
    },

    {
      key: 'transit',
      label: '대중교통',
      internalRouting: false,
    },
  ])

export const ROUTE_PRIORITIES =
  Object.freeze([
    {
      key: 'RECOMMEND',
      label: '추천 경로',
    },

    {
      key: 'TIME',
      label: '최단 시간',
    },

    {
      key: 'DISTANCE',
      label: '최단 거리',
    },
  ])

export class MobilityServiceError
  extends Error {
  constructor(
    code,
    message,
    detail,
  ) {
    super(message)

    this.name =
      'MobilityServiceError'

    this.code = code
    this.detail = detail
  }
}

const toFiniteNumber = (
  value,
) => {
  const number = Number(value)

  return Number.isFinite(number)
    ? number
    : null
}

export const normalizeMobilityCoordinate =
  (
    source,
    name = '',
  ) => {
    const latitude =
      toFiniteNumber(
        source?.latitude ??
        source?.lat ??
        source?.mapy,
      )

    const longitude =
      toFiniteNumber(
        source?.longitude ??
        source?.lng ??
        source?.mapx,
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

      name: String(
        source?.name ??
        source?.title ??
        name,
      ).trim(),
    }
  }

const toRadians = (
  degree,
) => {
  return (
    degree *
    Math.PI /
    180
  )
}

export const calculateStraightDistanceMeters =
  (
    origin,
    destination,
  ) => {
    const start =
      normalizeMobilityCoordinate(
        origin,
      )

    const end =
      normalizeMobilityCoordinate(
        destination,
      )

    if (!start || !end) {
      return null
    }

    const earthRadiusMeters =
      6371000

    const latitudeDelta =
      toRadians(
        end.latitude -
        start.latitude,
      )

    const longitudeDelta =
      toRadians(
        end.longitude -
        start.longitude,
      )

    const startLatitude =
      toRadians(
        start.latitude,
      )

    const endLatitude =
      toRadians(
        end.latitude,
      )

    const a =
      Math.sin(
        latitudeDelta / 2,
      ) ** 2 +
      Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(
        longitudeDelta / 2,
      ) ** 2

    const centralAngle =
      2 *
      Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a),
      )

    return Math.round(
      earthRadiusMeters *
      centralAngle,
    )
  }

export const createKakaoMapDirectionUrl =
  (
    destination,
  ) => {
    const coordinate =
      normalizeMobilityCoordinate(
        destination,
        '목적지',
      )

    if (!coordinate) {
      return ''
    }

    const destinationName =
      encodeURIComponent(
        coordinate.name ||
        '목적지',
      )

    return [
      'https://map.kakao.com/link/to/',
      destinationName,
      ',',
      coordinate.latitude,
      ',',
      coordinate.longitude,
    ].join('')
  }

const readResponsePayload = async (
  response,
) => {
  const text =
    await response.text()

  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return {
      error: text,
    }
  }
}

export const requestCarDirections =
  async ({
    origin,
    destination,
    priority = 'RECOMMEND',
    timeoutMs =
      DEFAULT_REQUEST_TIMEOUT_MS,
  }) => {
    const normalizedOrigin =
      normalizeMobilityCoordinate(
        origin,
        '현재 위치',
      )

    const normalizedDestination =
      normalizeMobilityCoordinate(
        destination,
        '목적지',
      )

    if (!normalizedOrigin) {
      throw new MobilityServiceError(
        'INVALID_ORIGIN',
        '출발지 좌표가 없습니다.',
      )
    }

    if (!normalizedDestination) {
      throw new MobilityServiceError(
        'INVALID_DESTINATION',
        '목적지 좌표가 없습니다.',
      )
    }

    const abortController =
      new AbortController()

    const timeoutId =
      globalThis.setTimeout(
        () => {
          abortController.abort()
        },

        timeoutMs,
      )

    try {
      const response =
        await fetch(
          MOBILITY_FUNCTION_URL,

          {
            method: 'POST',

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({
              origin:
                normalizedOrigin,

              destination:
                normalizedDestination,

              priority,
            }),

            signal:
              abortController.signal,
          },
        )

      const payload =
        await readResponsePayload(
          response,
        )

      if (!response.ok) {
        throw new MobilityServiceError(
          'ROUTE_REQUEST_FAILED',

          payload?.error ||
          '자동차 길찾기 요청에 실패했습니다.',

          payload?.detail ??
          null,
        )
      }

      if (
        !payload ||
        !Number.isFinite(
          Number(
            payload.distanceMeters,
          ),
        )
      ) {
        throw new MobilityServiceError(
          'INVALID_ROUTE_RESPONSE',

          '길찾기 응답 형식이 올바르지 않습니다.',
        )
      }

      return {
        ...payload,

        distanceMeters:
          Number(
            payload.distanceMeters,
          ),

        durationSeconds:
          Number(
            payload.durationSeconds ??
            0,
          ),

        path:
          Array.isArray(
            payload.path,
          )
            ? payload.path
            : [],
      }
    } catch (error) {
      if (
        error?.name ===
        'AbortError'
      ) {
        throw new MobilityServiceError(
          'ROUTE_TIMEOUT',

          '자동차 길찾기 요청 시간이 초과되었습니다.',
        )
      }

      if (
        error instanceof
        MobilityServiceError
      ) {
        throw error
      }

      throw new MobilityServiceError(
        'NETWORK_ERROR',

        '길찾기 서버에 연결하지 못했습니다.',

        error instanceof Error
          ? error.message
          : null,
      )
    } finally {
      globalThis.clearTimeout(
        timeoutId,
      )
    }
  }

export const formatRouteDistance =
  (distanceMeters) => {
    const distance =
      Number(distanceMeters)

    if (!Number.isFinite(distance)) {
      return '-'
    }

    if (distance < 1000) {
      return `${Math.round(
        distance,
      ).toLocaleString(
        'ko-KR',
      )}m`
    }

    return `${(
      distance / 1000
    ).toFixed(1)}km`
  }

export const formatRouteDuration =
  (durationSeconds) => {
    const seconds =
      Number(durationSeconds)

    if (!Number.isFinite(seconds)) {
      return '-'
    }

    const totalMinutes =
      Math.max(
        1,
        Math.round(
          seconds / 60,
        ),
      )

    const hours =
      Math.floor(
        totalMinutes / 60,
      )

    const minutes =
      totalMinutes % 60

    if (!hours) {
      return `${minutes}분`
    }

    if (!minutes) {
      return `${hours}시간`
    }

    return `${hours}시간 ${minutes}분`
  }