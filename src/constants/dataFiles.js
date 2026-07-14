export const SEOUL_DATA_FILES = Object.freeze([
    {
        key: 'attractions',
        label: '관광지',
        shortLabel: '관광지',
        contentTypeId: '12',
        total: 783,
        fileName: '서울.관광지.json',
        path: '/data/seoul/서울.관광지.json',
    },
    {
        key: 'culture',
        label: '문화시설',
        shortLabel: '문화',
        contentTypeId: '14',
        total: 566,
        fileName: '서울.문화시설.json',
        path: '/data/seoul/서울.문화시설.json',
    },
    {
        key: 'festivals',
        label: '축제·공연·행사',
        shortLabel: '축제·행사',
        contentTypeId: '15',
        total: 201,
        fileName: '서울.축제공연행사.json',
        path: '/data/seoul/서울.축제공연행사.json',
    },
    {
        key: 'courses',
        label: '여행코스',
        shortLabel: '여행코스',
        contentTypeId: '25',
        total: 51,
        fileName: '서울.여행코스.json',
        path: '/data/seoul/서울.여행코스.json',
    },
    {
        key: 'leports',
        label: '레포츠',
        shortLabel: '레포츠',
        contentTypeId: '28',
        total: 126,
        fileName: '서울.레포츠.json',
        path: '/data/seoul/서울.레포츠.json',
    },
    {
        key: 'accommodations',
        label: '숙박',
        shortLabel: '숙박',
        contentTypeId: '32',
        total: 423,
        fileName: '서울.숙박.json',
        path: '/data/seoul/서울.숙박.json',
    },
    {
        key: 'shopping',
        label: '쇼핑',
        shortLabel: '쇼핑',
        contentTypeId: '38',
        total: 4368,
        fileName: '서울.쇼핑.json',
        path: '/data/seoul/서울.쇼핑.json',
    },
])

export const SEOUL_DATA_FILE_MAP = Object.freeze(
    Object.fromEntries(
        SEOUL_DATA_FILES.map((dataFile) => [dataFile.key, dataFile]),
    ),
)

export const SEOUL_TOTAL_PLACE_COUNT = SEOUL_DATA_FILES.reduce(
    (total, dataFile) => total + dataFile.total,
    0,
)