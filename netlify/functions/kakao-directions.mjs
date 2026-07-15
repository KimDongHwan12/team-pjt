const KAKAO_DIRECTIONS_URL =
  'https://apis-navi.kakaomobility.com/v1/directions'

const ALLOWED_PRIORITIES =
  new Set([
    'RECOMMEND',
    'TIME',
    'DISTANCE',
  ])

const JSON_HEADERS = {
  'Content-Type':
    'application/json; charset=utf-8',

  'Cache-Control':
    'no-store',
}

const createJsonResponse = (
  body,
  status = 200,
) => {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: JSON_HEADERS,
    },
  )
}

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
  label,
) => {
  const latitude =
    toFiniteNumber(
      source?.latitude ??
      source?.lat,
    )

  const longitude =
    toFiniteNumber(
      source?.longitude ??
      source?.lng,
    )

  if (
    latitude === null ||
    longitude === null
  ) {
    throw new Error(
      `${label} 좌표가 올바르지 않습니다.`,
    )
  }

  if (
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error(
      `${label} 좌표 범위를 확인해 주세요.`,
    )
  }

  return {
    latitude,
    longitude,

    name: String(
      source?.name ?? label,
    )
      .replaceAll(',', ' ')
      .trim()
      .slice(0, 80),
  }
}

const buildCoordinateParameter = (
  coordinate,
) => {
  return [
    coordinate.longitude,
    coordinate.latitude,
    `name=${coordinate.name}`,
  ].join(',')
}

const extractRoutePath = (
  route,
) => {
  const path = []

  const sections =
    Array.isArray(route?.sections)
      ? route.sections
      : []

  sections.forEach((section) => {
    const roads =
      Array.isArray(section?.roads)
        ? section.roads
        : []

    roads.forEach((road) => {
      const vertexes =
        Array.isArray(
          road?.vertexes,
        )
          ? road.vertexes
          : []

      for (
        let index = 0;
        index < vertexes.length;
        index += 2
      ) {
        const longitude =
          toFiniteNumber(
            vertexes[index],
          )

        const latitude =
          toFiniteNumber(
            vertexes[index + 1],
          )

        if (
          longitude === null ||
          latitude === null
        ) {
          continue
        }

        const previous =
          path[path.length - 1]

        if (
          previous &&
          previous.longitude ===
            longitude &&
          previous.latitude ===
            latitude
        ) {
          continue
        }

        path.push({
          longitude,
          latitude,
        })
      }
    })
  })

  return path
}

const readErrorPayload = async (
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
      message: text,
    }
  }
}

export default async (
  request,
) => {
  if (
    request.method === 'OPTIONS'
  ) {
    return new Response(null, {
      status: 204,

      headers: {
        Allow: 'POST, OPTIONS',
      },
    })
  }

  if (
    request.method !== 'POST'
  ) {
    return createJsonResponse(
      {
        error:
          'POST 요청만 허용됩니다.',
      },

      405,
    )
  }

  const apiKey = String(
    process.env
      .KAKAO_MOBILITY_REST_API_KEY ??
      '',
  ).trim()

  if (!apiKey) {
    return createJsonResponse(
      {
        error:
          '카카오모빌리티 REST API 키가 설정되지 않았습니다.',
      },

      500,
    )
  }

  try {
    const body =
      await request.json()

    const origin =
      normalizeCoordinate(
        body.origin,
        '출발지',
      )

    const destination =
      normalizeCoordinate(
        body.destination,
        '목적지',
      )

    const requestedPriority =
      String(
        body.priority ??
        'RECOMMEND',
      ).toUpperCase()

    const priority =
      ALLOWED_PRIORITIES.has(
        requestedPriority,
      )
        ? requestedPriority
        : 'RECOMMEND'

    const searchParams =
      new URLSearchParams({
        origin:
          buildCoordinateParameter(
            origin,
          ),

        destination:
          buildCoordinateParameter(
            destination,
          ),

        priority,

        summary: 'false',

        alternatives: 'false',

        road_details: 'false',

        car_type: '1',

        car_fuel: 'GASOLINE',

        car_hipass: 'false',
      })

    const kakaoResponse =
      await fetch(
        `${KAKAO_DIRECTIONS_URL}?${searchParams.toString()}`,

        {
          method: 'GET',

          headers: {
            Authorization:
              `KakaoAK ${apiKey}`,

            'Content-Type':
              'application/json',
          },
        },
      )

    if (!kakaoResponse.ok) {
      const errorPayload =
        await readErrorPayload(
          kakaoResponse,
        )

      console.error(
        '카카오모빌리티 API 오류',
        {
          status:
            kakaoResponse.status,

          payload:
            errorPayload,
        },
      )

      return createJsonResponse(
        {
          error:
            '카카오모빌리티 길찾기 요청에 실패했습니다.',

          status:
            kakaoResponse.status,

          detail:
            errorPayload?.msg ??
            errorPayload?.message ??
            null,
        },

        kakaoResponse.status >= 500
          ? 502
          : kakaoResponse.status,
      )
    }

    const payload =
      await kakaoResponse.json()

    const route =
      Array.isArray(
        payload.routes,
      )
        ? payload.routes[0]
        : null

    if (!route) {
      return createJsonResponse(
        {
          error:
            '길찾기 결과가 없습니다.',
        },

        404,
      )
    }

    if (
      Number(route.result_code) !== 0
    ) {
      return createJsonResponse(
        {
          error:
            route.result_msg ||
            '자동차 경로를 찾지 못했습니다.',

          resultCode:
            route.result_code,
        },

        422,
      )
    }

    const summary =
      route.summary ?? {}

    const fare =
      summary.fare ?? {}

    return createJsonResponse({
      provider:
        'kakao-mobility',

      priority:
        summary.priority ??
        priority,

      distanceMeters:
        Number(
          summary.distance ?? 0,
        ),

      durationSeconds:
        Number(
          summary.duration ?? 0,
        ),

      fare: {
        taxi:
          Number(
            fare.taxi ?? 0,
          ),

        toll:
          Number(
            fare.toll ?? 0,
          ),
      },

      origin: {
        name:
          summary.origin?.name ||
          origin.name,

        longitude:
          Number(
            summary.origin?.x ??
            origin.longitude,
          ),

        latitude:
          Number(
            summary.origin?.y ??
            origin.latitude,
          ),
      },

      destination: {
        name:
          summary.destination?.name ||
          destination.name,

        longitude:
          Number(
            summary.destination?.x ??
            destination.longitude,
          ),

        latitude:
          Number(
            summary.destination?.y ??
            destination.latitude,
          ),
      },

      bound:
        summary.bound ?? null,

      path:
        extractRoutePath(
          route,
        ),
    })
  } catch (error) {
    console.error(
      '길찾기 함수 처리 실패',
      error,
    )

    return createJsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : '길찾기 요청을 처리하지 못했습니다.',
      },

      400,
    )
  }
}