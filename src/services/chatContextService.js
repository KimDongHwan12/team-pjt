import {
    CHAT_BOARD_CANDIDATE_LIMIT,
    CHAT_PLACE_CANDIDATE_LIMIT,
} from '../constants/chat'

import {
    SEOUL_DATA_FILES,
} from '../constants/dataFiles'

import {
    getBoardPosts,
} from './boardService'

import {
    loadAllPlaceCategories,
} from './seoulDataService'

import {
    normalizeSearchText,
} from '../utils/text'

const STOP_WORDS = new Set([
    '서울',
    '서울에서',
    '서울의',
    '장소',
    '곳',
    '어디',
    '알려줘',
    '추천',
    '추천해줘',
    '찾아줘',
    '보여줘',
    '관련',
    '정보',
    '있어',
    '있나요',
])

const CONTENT_TYPE_KEYWORDS =
    Object.freeze({
        12: [
            '관광',
            '관광지',
            '명소',
            '공원',
            '산책',
            '힐링',
            '나들이',
        ],

        14: [
            '문화',
            '문화시설',
            '박물관',
            '미술관',
            '전시',
            '공연장',
            '갤러리',
        ],

        15: [
            '축제',
            '공연',
            '행사',
            '이벤트',
        ],

        25: [
            '여행코스',
            '코스',
            '동선',
        ],

        28: [
            '레포츠',
            '운동',
            '체험',
            '둘레길',
            '트레킹',
        ],

        32: [
            '숙박',
            '호텔',
            '숙소',
        ],

        38: [
            '쇼핑',
            '시장',
            '백화점',
            '상점',
            '몰',
        ],
    })

const FOOD_KEYWORDS = [
    '음식',
    '음식점',
    '맛집',
    '식당',
    '카페',
    '먹을',
]

const SCHEDULE_KEYWORDS = [
    '일정',
    '날짜',
    '기간',
    '언제',
    '시작일',
    '종료일',
]

const BUSINESS_INFO_KEYWORDS = [
    '운영시간',
    '영업시간',
    '휴무',
    '입장료',
    '가격',
    '요금',
    '예약',
]

const BOARD_KEYWORDS = [
    '게시글',
    '게시판',
    '커뮤니티',
    '후기',
    '질문',
    '동행',
]

const includesAnyKeyword = (
    normalizedQuestion,
    keywords,
) => {
    return keywords.some((keyword) => {
        return normalizedQuestion.includes(
            normalizeSearchText(keyword),
        )
    })
}

const tokenizeQuestion = (question) => {
    return normalizeSearchText(question)
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => {
            return (
                token.length >= 2 &&
                !STOP_WORDS.has(token)
            )
        })
        .slice(0, 12)
}

const detectPreferredTypeKeys = (
    normalizedQuestion,
) => {
    const detectedTypeKeys = new Set()

    SEOUL_DATA_FILES.forEach((source) => {
        const contentTypeId = String(
            source.contentTypeId,
        )

        const keywords =
            CONTENT_TYPE_KEYWORDS[contentTypeId] ??
            []

        if (
            includesAnyKeyword(
                normalizedQuestion,
                keywords,
            )
        ) {
            detectedTypeKeys.add(source.key)
        }
    })

    return detectedTypeKeys
}

const scorePlace = (
    place,
    {
        normalizedQuestion,
        tokens,
        preferredTypeKeys,
    },
) => {
    const normalizedTitle =
        normalizeSearchText(place.title)

    const normalizedAddress =
        normalizeSearchText(place.address)

    const normalizedType =
        normalizeSearchText(place.typeLabel)

    let score = 0

    if (
        normalizedTitle &&
        normalizedQuestion.includes(
            normalizedTitle,
        )
    ) {
        score += 100
    }

    tokens.forEach((token) => {
        if (normalizedTitle === token) {
            score += 60
        } else if (
            normalizedTitle.includes(token)
        ) {
            score += 28
        }

        if (
            normalizedAddress.includes(token)
        ) {
            score += 12
        }

        if (
            normalizedType.includes(token)
        ) {
            score += 15
        }
    })

    if (
        preferredTypeKeys.has(place.typeKey)
    ) {
        score += 40
    }

    if (place.imageUrl) {
        score += 3
    }

    if (place.address) {
        score += 2
    }

    return score
}

const selectBalancedDefaultPlaces = (
    places,
) => {
    const selectedPlaces = []

    SEOUL_DATA_FILES.forEach((source) => {
        const categoryPlace = places
            .filter((place) => {
                return (
                    place.typeKey === source.key &&
                    place.title
                )
            })
            .sort((firstPlace, secondPlace) => {
                const firstQuality =
                    Number(Boolean(firstPlace.imageUrl)) +
                    Number(Boolean(firstPlace.address))

                const secondQuality =
                    Number(Boolean(secondPlace.imageUrl)) +
                    Number(Boolean(secondPlace.address))

                return (
                    secondQuality - firstQuality ||
                    firstPlace.title.localeCompare(
                        secondPlace.title,
                        'ko',
                    )
                )
            })[0]

        if (categoryPlace) {
            selectedPlaces.push(categoryPlace)
        }
    })

    return selectedPlaces.slice(
        0,
        CHAT_PLACE_CANDIDATE_LIMIT,
    )
}

const searchPlaceCandidates = (
    places,
    question,
) => {
    const normalizedQuestion =
        normalizeSearchText(question)

    const tokens = tokenizeQuestion(question)

    const preferredTypeKeys =
        detectPreferredTypeKeys(
            normalizedQuestion,
        )

    if (
        tokens.length === 0 &&
        preferredTypeKeys.size === 0
    ) {
        return selectBalancedDefaultPlaces(
            places,
        )
    }

    const scoredPlaces = places
        .map((place) => ({
            place,
            score: scorePlace(place, {
                normalizedQuestion,
                tokens,
                preferredTypeKeys,
            }),
        }))
        .filter(({ score }) => score > 0)
        .sort((firstResult, secondResult) => {
            return (
                secondResult.score -
                firstResult.score ||
                firstResult.place.title.localeCompare(
                    secondResult.place.title,
                    'ko',
                ) ||
                firstResult.place.id.localeCompare(
                    secondResult.place.id,
                )
            )
        })

    if (scoredPlaces.length === 0) {
        return selectBalancedDefaultPlaces(
            places,
        )
    }

    return scoredPlaces
        .slice(
            0,
            CHAT_PLACE_CANDIDATE_LIMIT,
        )
        .map(({ place }) => place)
}

const createPostExcerpt = (content) => {
    const normalizedContent = String(
        content ?? '',
    )
        .replace(/\s+/g, ' ')
        .trim()

    if (normalizedContent.length <= 160) {
        return normalizedContent
    }

    return `${normalizedContent.slice(0, 160)}…`
}

const scoreBoardPost = (
    post,
    tokens,
    normalizedQuestion,
) => {
    const normalizedTitle =
        normalizeSearchText(post.title)

    const normalizedContent =
        normalizeSearchText(post.content)

    let score = 0

    if (
        normalizedTitle &&
        normalizedQuestion.includes(
            normalizedTitle,
        )
    ) {
        score += 80
    }

    tokens.forEach((token) => {
        if (normalizedTitle.includes(token)) {
            score += 25
        }

        if (
            normalizedContent.includes(token)
        ) {
            score += 8
        }
    })

    return score
}

const searchBoardCandidates = (
    question,
) => {
    const normalizedQuestion =
        normalizeSearchText(question)

    const tokens = tokenizeQuestion(question)
    const posts = getBoardPosts()

    const isBoardQuestion =
        includesAnyKeyword(
            normalizedQuestion,
            BOARD_KEYWORDS,
        )

    if (
        !isBoardQuestion &&
        tokens.length === 0
    ) {
        return []
    }

    return posts
        .map((post) => ({
            post,
            score: scoreBoardPost(
                post,
                tokens,
                normalizedQuestion,
            ),
        }))
        .filter(({ score }) => {
            return score > 0
        })
        .sort((firstResult, secondResult) => {
            return (
                secondResult.score -
                firstResult.score ||
                new Date(
                    secondResult.post.createdAt,
                ).getTime() -
                new Date(
                    firstResult.post.createdAt,
                ).getTime()
            )
        })
        .slice(
            0,
            CHAT_BOARD_CANDIDATE_LIMIT,
        )
        .map(({ post }) => ({
            id: post.id,
            title: post.title,
            category: post.category,
            excerpt: createPostExcerpt(
                post.content,
            ),
            createdAt: post.createdAt,
        }))
}

const createLimitations = (
    normalizedQuestion,
) => {
    const limitations = []

    if (
        includesAnyKeyword(
            normalizedQuestion,
            FOOD_KEYWORDS,
        )
    ) {
        limitations.push(
            '현재 프로젝트에 연결된 서울 데이터에는 음식점 JSON이 포함되어 있지 않습니다.',
        )
    }

    if (
        normalizedQuestion.includes('축제') &&
        includesAnyKeyword(
            normalizedQuestion,
            SCHEDULE_KEYWORDS,
        )
    ) {
        limitations.push(
            '현재 연결된 축제 JSON에는 행사 시작일과 종료일 필드가 없어 정확한 일정은 안내할 수 없습니다.',
        )
    }

    if (
        includesAnyKeyword(
            normalizedQuestion,
            BUSINESS_INFO_KEYWORDS,
        )
    ) {
        limitations.push(
            '제공 JSON에 운영시간, 휴무일, 가격 또는 예약 정보가 없는 경우 해당 내용을 추정하지 않습니다.',
        )
    }

    return limitations
}

const toChatPlace = (place) => ({
    id: place.id,
    title: place.title,
    typeKey: place.typeKey,
    typeLabel: place.typeLabel,
    address: place.address,
    telephone: place.telephone,
    latitude: place.latitude,
    longitude: place.longitude,
})

export const buildChatContext = async (
    question,
) => {
    const normalizedQuestion =
        normalizeSearchText(question)

    const placeResult =
        await loadAllPlaceCategories()

    const validPlaces =
        placeResult.places.filter((place) => {
            return (
                place.id &&
                place.title
            )
        })

    const places = searchPlaceCandidates(
        validPlaces,
        question,
    ).map(toChatPlace)

    const boardPosts =
        searchBoardCandidates(question)

    return {
        question,
        normalizedQuestion,
        places,
        boardPosts,
        limitations:
            createLimitations(
                normalizedQuestion,
            ),
        dataErrors: placeResult.errors.map(
            (error) => {
                return String(
                    error?.message ??
                    '일부 데이터 로딩 실패',
                )
            },
        ),
    }
}