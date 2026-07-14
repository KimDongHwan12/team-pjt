import {
    RATING_CHANGED_EVENT,
    RATING_COMMENT_MAX_LENGTH,
    RATING_MAX_VALUE,
    RATING_MIN_VALUE,
    RATING_STORAGE_KEY,
} from '../constants/ratings'

const createRatingError = (code, message) => {
    const error = new Error(message)

    error.code = code

    return error
}

const createRatingId = () => {
    if (
        globalThis.crypto &&
        typeof globalThis.crypto.randomUUID ===
        'function'
    ) {
        return globalThis.crypto.randomUUID()
    }

    return [
        Date.now().toString(36),
        Math.random().toString(36).slice(2),
    ].join('-')
}

const notifyRatingChanged = () => {
    if (typeof window === 'undefined') {
        return
    }

    window.dispatchEvent(
        new Event(RATING_CHANGED_EVENT),
    )
}

const normalizeStoredRating = (ratingRecord) => {
    if (
        !ratingRecord ||
        typeof ratingRecord !== 'object'
    ) {
        return null
    }

    const id = String(
        ratingRecord.id ?? '',
    ).trim()

    const poiId = String(
        ratingRecord.poiId ?? '',
    ).trim()

    const rating = Number(ratingRecord.rating)

    const comment = String(
        ratingRecord.comment ?? '',
    ).trim()

    const createdAt = String(
        ratingRecord.createdAt ?? '',
    ).trim()

    if (
        !id ||
        !poiId ||
        !createdAt ||
        !Number.isInteger(rating) ||
        rating < RATING_MIN_VALUE ||
        rating > RATING_MAX_VALUE
    ) {
        return null
    }

    return {
        id,
        poiId,
        rating,
        comment,
        createdAt,
    }
}

const readStoredRatings = () => {
    if (typeof window === 'undefined') {
        return []
    }

    const storedValue =
        window.localStorage.getItem(
            RATING_STORAGE_KEY,
        )

    if (!storedValue) {
        return []
    }

    try {
        const parsedValue = JSON.parse(storedValue)

        if (!Array.isArray(parsedValue)) {
            return []
        }

        return parsedValue
            .map(normalizeStoredRating)
            .filter(Boolean)
    } catch (error) {
        console.error(
            '별점 localStorage 데이터를 읽지 못했습니다.',
            error,
        )

        return []
    }
}

const writeStoredRatings = (ratings) => {
    if (typeof window === 'undefined') {
        throw createRatingError(
            'STORAGE_UNAVAILABLE',
            '브라우저 저장소를 사용할 수 없습니다.',
        )
    }

    try {
        window.localStorage.setItem(
            RATING_STORAGE_KEY,
            JSON.stringify(ratings),
        )

        notifyRatingChanged()
    } catch (error) {
        console.error(
            '별점 데이터를 저장하지 못했습니다.',
            error,
        )

        throw createRatingError(
            'STORAGE_WRITE_FAILED',
            '별점을 브라우저에 저장하지 못했습니다.',
        )
    }
}

const validateRatingInput = ({
    poiId,
    rating,
    comment = '',
}) => {
    const normalizedPoiId = String(
        poiId ?? '',
    ).trim()

    const normalizedRating = Number(rating)

    const normalizedComment = String(
        comment ?? '',
    ).trim()

    if (!normalizedPoiId) {
        throw createRatingError(
            'POI_ID_REQUIRED',
            '별점을 기록할 장소 정보가 없습니다.',
        )
    }

    if (
        !Number.isInteger(normalizedRating) ||
        normalizedRating < RATING_MIN_VALUE ||
        normalizedRating > RATING_MAX_VALUE
    ) {
        throw createRatingError(
            'INVALID_RATING',
            '별점은 1점부터 5점까지 선택해야 합니다.',
        )
    }

    if (
        normalizedComment.length >
        RATING_COMMENT_MAX_LENGTH
    ) {
        throw createRatingError(
            'COMMENT_TOO_LONG',
            `별점 의견은 ${RATING_COMMENT_MAX_LENGTH}자 이하로 입력해 주세요.`,
        )
    }

    return {
        poiId: normalizedPoiId,
        rating: normalizedRating,
        comment: normalizedComment,
    }
}

export const calculateRatingSummary = (
    ratingRecords,
) => {
    const validRatings = (
        Array.isArray(ratingRecords)
            ? ratingRecords
            : []
    )
        .map((ratingRecord) => {
            if (typeof ratingRecord === 'number') {
                return ratingRecord
            }

            return Number(ratingRecord?.rating)
        })
        .filter((rating) => {
            return (
                Number.isInteger(rating) &&
                rating >= RATING_MIN_VALUE &&
                rating <= RATING_MAX_VALUE
            )
        })

    if (validRatings.length === 0) {
        return {
            average: null,
            count: 0,
        }
    }

    const total = validRatings.reduce(
        (sum, rating) => sum + rating,
        0,
    )

    const average = Number(
        (total / validRatings.length).toFixed(1),
    )

    return {
        average,
        count: validRatings.length,
    }
}

export const addPlaceRating = (input) => {
    const normalizedInput =
        validateRatingInput(input)

    const ratings = readStoredRatings()

    const newRating = {
        id: createRatingId(),
        poiId: normalizedInput.poiId,
        rating: normalizedInput.rating,
        comment: normalizedInput.comment,
        createdAt: new Date().toISOString(),
    }

    writeStoredRatings([
        newRating,
        ...ratings,
    ])

    return {
        ...newRating,
    }
}

export const getPlaceRatings = (poiId) => {
    const normalizedPoiId = String(
        poiId ?? '',
    ).trim()

    if (!normalizedPoiId) {
        return []
    }

    return readStoredRatings()
        .filter((ratingRecord) => {
            return (
                ratingRecord.poiId === normalizedPoiId
            )
        })
        .sort((firstRating, secondRating) => {
            return (
                new Date(
                    secondRating.createdAt,
                ).getTime() -
                new Date(
                    firstRating.createdAt,
                ).getTime()
            )
        })
}

export const getPlaceRatingSummary = (
    poiId,
) => {
    return calculateRatingSummary(
        getPlaceRatings(poiId),
    )
}

export const getRatingSummaryMap = () => {
    const ratingGroups = new Map()

    readStoredRatings().forEach(
        (ratingRecord) => {
            const placeRatings =
                ratingGroups.get(
                    ratingRecord.poiId,
                ) ?? []

            placeRatings.push(ratingRecord)

            ratingGroups.set(
                ratingRecord.poiId,
                placeRatings,
            )
        },
    )

    const summaryMap = new Map()

    ratingGroups.forEach(
        (ratingRecords, poiId) => {
            summaryMap.set(
                poiId,
                calculateRatingSummary(
                    ratingRecords,
                ),
            )
        },
    )

    return summaryMap
}

export const clearAllRatings = () => {
    if (typeof window === 'undefined') {
        return
    }

    window.localStorage.removeItem(
        RATING_STORAGE_KEY,
    )

    notifyRatingChanged()
}