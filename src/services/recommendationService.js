import {
    SEOUL_DATA_FILE_MAP,
} from '../constants/dataFiles'

import {
    loadAllPlaceCategories,
} from './seoulDataService'

import {
    calculateDistanceKm,
} from '../utils/distance'

import {
    getRatingSummaryMap,
} from './ratingService'

const BASE_SCORE_THEORETICAL_MAX = 108
const BASE_SCORE_LIMIT = 90
const RATING_SCORE_LIMIT = 10

const DURATION_RULES = Object.freeze({
    30: {
        placeCount: 1,
        stayMinutes: 20,
        maxBetweenDistanceKm: 0,
    },

    60: {
        placeCount: 2,
        stayMinutes: 22,
        maxBetweenDistanceKm: 0.8,
    },

    90: {
        placeCount: 3,
        stayMinutes: 22,
        maxBetweenDistanceKm: 1.1,
    },
})

const hashString = (value) => {
    let hash = 0

    for (let index = 0; index < value.length; index += 1) {
        hash =
            (hash * 31 + value.charCodeAt(index)) >>> 0
    }

    return hash
}

const getVariantScore = (placeId, variant) => {
    const hash = hashString(`${placeId}-${variant}`)

    return (hash % 1000) / 1000
}

const getQualityScore = (
    place,
    {
        selectedCategory,
        origin,
        variant,
        ratingSummaryMap,
    },
) => {
    let score = 0

    if (
        selectedCategory !== 'all' &&
        place.typeKey === selectedCategory
    ) {
        score += 40
    }

    if (place.imageUrl) {
        score += 9
    }

    if (place.address) {
        score += 6
    }

    if (place.telephone) {
        score += 2
    }

    if (place.hasCoordinate) {
        score += 8
    }

    if (origin && place.hasCoordinate) {
        const distance = calculateDistanceKm(
            origin.latitude,
            origin.longitude,
            place.latitude,
            place.longitude,
        )

        if (distance !== null) {
            score += Math.max(0, 35 - distance * 4)
        }
    }

    score += getVariantScore(place.id, variant) * 8

    const normalizedBaseScore = Math.min(
        BASE_SCORE_LIMIT,
        (
            score /
            BASE_SCORE_THEORETICAL_MAX
        ) * BASE_SCORE_LIMIT,
    )

    const ratingSummary =
        ratingSummaryMap?.get(place.id)

    const ratingScore =
        ratingSummary?.count > 0
            ? (
                ratingSummary.average /
                5
            ) * RATING_SCORE_LIMIT
            : 0

    return normalizedBaseScore + ratingScore
}

const getDistanceBetweenPlaces = (
    firstPlace,
    secondPlace,
) => {
    if (
        !firstPlace?.hasCoordinate ||
        !secondPlace?.hasCoordinate
    ) {
        return null
    }

    return calculateDistanceKm(
        firstPlace.latitude,
        firstPlace.longitude,
        secondPlace.latitude,
        secondPlace.longitude,
    )
}

const selectFirstPlace = (
    candidates,
    options,
) => {
    return [...candidates].sort((first, second) => {
        return (
            getQualityScore(second, options) -
            getQualityScore(first, options)
        )
    })[0]
}

const selectNextPlace = (
    candidates,
    previousPlace,
    rule,
    options,
) => {
    const candidatesWithDistance = candidates
        .map((place) => {
            const distance = getDistanceBetweenPlaces(
                previousPlace,
                place,
            )

            const qualityScore = getQualityScore(
                place,
                options,
            )

            return {
                place,
                distance,
                score:
                    qualityScore -
                    (Number.isFinite(distance)
                        ? distance * 12
                        : 40),
            }
        })
        .filter(({ distance }) => {
            return Number.isFinite(distance)
        })

    const nearbyCandidates =
        candidatesWithDistance.filter(({ distance }) => {
            return distance <= rule.maxBetweenDistanceKm
        })

    const candidatePool =
        nearbyCandidates.length > 0
            ? nearbyCandidates
            : candidatesWithDistance

    return [...candidatePool].sort(
        (first, second) => {
            if (nearbyCandidates.length > 0) {
                return second.score - first.score
            }

            return (
                first.distance - second.distance ||
                second.score - first.score
            )
        },
    )[0] ?? null
}

const getRecommendationReasons = (
    place,
    {
        selectedCategory,
        distanceFromOriginKm,
        distanceFromPreviousKm,
    },
) => {
    const reasons = []

    if (
        selectedCategory !== 'all' &&
        place.typeKey === selectedCategory
    ) {
        reasons.push('선택한 관심 분야')
    }

    if (
        Number.isFinite(distanceFromOriginKm) &&
        distanceFromOriginKm <= 2
    ) {
        reasons.push('현재 위치와 가까움')
    }

    if (
        Number.isFinite(distanceFromPreviousKm) &&
        distanceFromPreviousKm <= 1
    ) {
        reasons.push('이전 장소와 가까움')
    }

    if (place.imageUrl) {
        reasons.push('대표 이미지 제공')
    }

    if (place.address) {
        reasons.push('주소 정보 제공')
    }

    return reasons.slice(0, 3)
}

const getCategoryLabel = (categoryKey) => {
    if (categoryKey === 'all') {
        return '전체 분야'
    }

    return (
        SEOUL_DATA_FILE_MAP[categoryKey]?.label ??
        '전체 분야'
    )
}

export const createRecommendation = async ({
    duration,
    categoryKey = 'all',
    origin = null,
    variant = 0,
}) => {
    const normalizedDuration = Number(duration)
    const rule = DURATION_RULES[normalizedDuration]

    if (!rule) {
        throw new Error(
            '추천 시간은 30분, 60분, 90분 중에서 선택해야 합니다.',
        )
    }

    const result = await loadAllPlaceCategories()

    const ratingSummaryMap =
        getRatingSummaryMap()

    const validPlaces = result.places.filter((place) => {
        return (
            place.id &&
            place.hasCoordinate &&
            place.isCoordinateInSeoul
        )
    })

    const filteredPlaces =
        categoryKey === 'all'
            ? validPlaces
            : validPlaces.filter(
                (place) => place.typeKey === categoryKey,
            )

    if (filteredPlaces.length === 0) {
        throw new Error(
            '선택한 조건에 맞는 장소를 찾지 못했습니다.',
        )
    }

    const scoreOptions = {
        selectedCategory: categoryKey,
        origin,
        variant,
        ratingSummaryMap,
    }

    const selectedPlaces = []

    const firstPlace = selectFirstPlace(
        filteredPlaces,
        scoreOptions,
    )

    if (!firstPlace) {
        throw new Error(
            '추천할 수 있는 장소가 없습니다.',
        )
    }

    selectedPlaces.push(firstPlace)

    while (
        selectedPlaces.length < rule.placeCount
    ) {
        const previousPlace =
            selectedPlaces[selectedPlaces.length - 1]

        const remainingPlaces =
            filteredPlaces.filter((place) => {
                return !selectedPlaces.some(
                    (selectedPlace) =>
                        selectedPlace.id === place.id &&
                        selectedPlace.typeKey === place.typeKey,
                )
            })

        const nextSelection = selectNextPlace(
            remainingPlaces,
            previousPlace,
            rule,
            scoreOptions,
        )

        if (!nextSelection) {
            break
        }

        selectedPlaces.push(nextSelection.place)
    }

    const routePlaces = selectedPlaces.map(
        (place, index) => {
            const previousPlace =
                index > 0
                    ? selectedPlaces[index - 1]
                    : null

            const distanceFromPreviousKm =
                previousPlace
                    ? getDistanceBetweenPlaces(
                        previousPlace,
                        place,
                    )
                    : null

            const distanceFromOriginKm =
                index === 0 && origin
                    ? calculateDistanceKm(
                        origin.latitude,
                        origin.longitude,
                        place.latitude,
                        place.longitude,
                    )
                    : null

            return {
                ...place,

                sequence: index + 1,

                recommendedStayMinutes:
                    rule.stayMinutes,

                distanceFromOriginKm,

                distanceFromPreviousKm,

                recommendationReasons:
                    getRecommendationReasons(place, {
                        selectedCategory: categoryKey,
                        distanceFromOriginKm,
                        distanceFromPreviousKm,
                    }),
            }
        },
    )

    const totalRouteDistanceKm =
        routePlaces.reduce((total, place) => {
            return (
                total +
                (Number.isFinite(
                    place.distanceFromPreviousKm,
                )
                    ? place.distanceFromPreviousKm
                    : 0)
            )
        }, 0)

    const totalStayMinutes =
        routePlaces.reduce((total, place) => {
            return (
                total + place.recommendedStayMinutes
            )
        }, 0)

    return {
        duration: normalizedDuration,

        categoryKey,

        categoryLabel:
            getCategoryLabel(categoryKey),

        placeCount: routePlaces.length,

        places: routePlaces,

        totalRouteDistanceKm,

        totalStayMinutes,

        bufferMinutes: Math.max(
            0,
            normalizedDuration - totalStayMinutes,
        ),

        usesCurrentLocation: Boolean(origin),

        locationLabel:
            origin?.label ?? '현재 위치 미사용',

        warnings: result.errors,
    }
}