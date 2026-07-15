export const MAP_CATEGORY_OPTIONS =
  Object.freeze([
    {
      key: 'tourist',
      detailKey: 'tourist',
      label: '관광지',
      contentTypeId: '12',
      fileName: '서울_관광지.json',
      color: '#2563eb',
    },

    {
      key: 'culture',
      detailKey: 'culture',
      label: '문화시설',
      contentTypeId: '14',
      fileName: '서울_문화시설.json',
      color: '#7c3aed',
    },

    {
      key: 'festival',
      detailKey: 'festival',
      label: '축제·행사',
      contentTypeId: '15',
      fileName: '서울_축제공연행사.json',
      color: '#db2777',
    },

    {
      key: 'course',
      detailKey: 'course',
      label: '여행코스',
      contentTypeId: '25',
      fileName: '서울_여행코스.json',
      color: '#0891b2',
    },

    {
      key: 'leports',
      detailKey: 'leports',
      label: '레포츠',
      contentTypeId: '28',
      fileName: '서울_레포츠.json',
      color: '#059669',
    },

    {
      key: 'accommodation',
      detailKey: 'accommodation',
      label: '숙박',
      contentTypeId: '32',
      fileName: '서울_숙박.json',
      color: '#d97706',
    },

    {
      key: 'shopping',
      detailKey: 'shopping',
      label: '쇼핑',
      contentTypeId: '38',
      fileName: '서울_쇼핑.json',
      color: '#475569',
    },
  ])

export const DEFAULT_MAP_CATEGORY_KEY =
  'tourist'

export const MAP_MARKER_LIMIT =
  1500

export const MAP_LIST_LIMIT =
  80

export const getMapCategory = (
  categoryKey,
) => {
  const normalizedKey = String(
    categoryKey ?? '',
  ).trim()

  return (
    MAP_CATEGORY_OPTIONS.find(
      (category) => {
        return (
          category.key ===
          normalizedKey
        )
      },
    ) ??
    MAP_CATEGORY_OPTIONS[0]
  )
}

export const isMapCategoryKey = (
  categoryKey,
) => {
  return MAP_CATEGORY_OPTIONS.some(
    (category) => {
      return (
        category.key ===
        categoryKey
      )
    },
  )
}