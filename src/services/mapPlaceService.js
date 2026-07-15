import {
  getMapCategory,
} from '../constants/mapCategories'

const categoryCache = new Map()

const SEOUL_COORDINATE_RANGE =
  Object.freeze({
    minLatitude: 37.3,
    maxLatitude: 37.75,
    minLongitude: 126.7,
    maxLongitude: 127.3,
  })

const toFiniteNumber = (
  value,
) => {
  const number = Number(value)

  return Number.isFinite(number)
    ? number
    : null
}

const isValidSeoulCoordinate = ({
  latitude,
  longitude,
}) => {
  if (
    latitude === null ||
    longitude === null
  ) {
    return false
  }

  return (
    latitude >=
      SEOUL_COORDINATE_RANGE
        .minLatitude &&
    latitude <=
      SEOUL_COORDINATE_RANGE
        .maxLatitude &&
    longitude >=
      SEOUL_COORDINATE_RANGE
        .minLongitude &&
    longitude <=
      SEOUL_COORDINATE_RANGE
        .maxLongitude
  )
}

const buildPublicDataUrl = (
  fileName,
) => {
  const baseUrl = String(
    import.meta.env.BASE_URL ??
      '/',
  )

  const normalizedBaseUrl =
    baseUrl.endsWith('/')
      ? baseUrl
      : `${baseUrl}/`

  return encodeURI(
    [
      normalizedBaseUrl,
      'data/seoul/',
      fileName,
    ].join(''),
  )
}

const normalizeAddress = (
  item,
) => {
  return [
    item.addr1,
    item.addr2,
  ]
    .map((value) => {
      return String(
        value ?? '',
      ).trim()
    })
    .filter(Boolean)
    .join(' ')
}

const normalizeMapPlace = (
  item,
  category,
) => {
  const latitude =
    toFiniteNumber(item.mapy)

  const longitude =
    toFiniteNumber(item.mapx)

  if (
    !isValidSeoulCoordinate({
      latitude,
      longitude,
    })
  ) {
    return null
  }

  const contentId = String(
    item.contentid ?? '',
  ).trim()

  const title = String(
    item.title ??
      '이름 없는 장소',
  ).trim()

  return {
    id: contentId,

    contentId,

    contentTypeId: String(
      item.contenttypeid ??
        category.contentTypeId,
    ),

    categoryKey:
      category.key,

    detailCategoryKey:
      category.detailKey,

    categoryLabel:
      category.label,

    color:
      category.color,

    title,

    address:
      normalizeAddress(item) ||
      '주소 정보 없음',

    telephone: String(
      item.tel ?? '',
    ).trim(),

    image: String(
      item.firstimage ??
        item.firstimage2 ??
        '',
    ).trim(),

    thumbnail: String(
      item.firstimage2 ??
        item.firstimage ??
        '',
    ).trim(),

    latitude,

    longitude,

    mapLevel:
      toFiniteNumber(
        item.mlevel,
      ),

    raw: item,
  }
}

const fetchCategoryPayload = async (
  category,
) => {
  const response = await fetch(
    buildPublicDataUrl(
      category.fileName,
    ),
  )

  if (!response.ok) {
    throw new Error(
      [
        category.label,
        '데이터를 불러오지 못했습니다.',
        `HTTP ${response.status}`,
      ].join(' '),
    )
  }

  const payload =
    await response.json()

  if (
    !payload ||
    !Array.isArray(payload.items)
  ) {
    throw new Error(
      `${category.label} JSON 형식이 올바르지 않습니다.`,
    )
  }

  return payload
}

export const loadMapPlacesByCategory =
  async (
    categoryKey,
    {
      force = false,
    } = {},
  ) => {
    const category =
      getMapCategory(categoryKey)

    if (
      !force &&
      categoryCache.has(category.key)
    ) {
      return categoryCache.get(
        category.key,
      )
    }

    const requestPromise =
      fetchCategoryPayload(
        category,
      )
        .then((payload) => {
          return payload.items
            .map((item) => {
              return normalizeMapPlace(
                item,
                category,
              )
            })
            .filter(Boolean)
        })
        .catch((error) => {
          categoryCache.delete(
            category.key,
          )

          throw error
        })

    categoryCache.set(
      category.key,
      requestPromise,
    )

    return requestPromise
  }

export const filterMapPlaces = (
  places,
  keyword,
) => {
  const normalizedKeyword =
    String(keyword ?? '')
      .trim()
      .toLocaleLowerCase('ko-KR')

  if (!normalizedKeyword) {
    return places
  }

  return places.filter(
    (place) => {
      const searchableText = [
        place.title,
        place.address,
        place.categoryLabel,
      ]
        .join(' ')
        .toLocaleLowerCase(
          'ko-KR',
        )

      return searchableText.includes(
        normalizedKeyword,
      )
    },
  )
}

export const clearMapPlaceCache =
  () => {
    categoryCache.clear()
  }