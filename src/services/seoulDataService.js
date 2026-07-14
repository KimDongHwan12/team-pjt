import {
    SEOUL_DATA_FILES,
    SEOUL_DATA_FILE_MAP,
} from '../constants/dataFiles'

import { normalizePlace } from '../utils/placeNormalizer'

const categoryCache = new Map()
const inFlightRequests = new Map()

const validateTourApiData = (data, source) => {
    if (!data || typeof data !== 'object') {
        throw new Error(`${source.label} 데이터 형식이 올바르지 않습니다.`)
    }

    if (!Array.isArray(data.items)) {
        throw new Error(
            `${source.label} 데이터에서 items 배열을 찾을 수 없습니다.`,
        )
    }

    return data
}

const fetchJsonFile = async (source) => {
    const response = await fetch(encodeURI(source.path), {
        method: 'GET',
        cache: 'force-cache',
    })

    if (!response.ok) {
        throw new Error(
            `${source.fileName} 파일을 불러오지 못했습니다. HTTP ${response.status}`,
        )
    }

    let data

    try {
        data = await response.json()
    } catch {
        throw new Error(
            `${source.fileName} 파일의 JSON 형식이 올바르지 않습니다.`,
        )
    }

    return validateTourApiData(data, source)
}

export const loadPlaceCategory = async (categoryKey) => {
    const source = SEOUL_DATA_FILE_MAP[categoryKey]

    if (!source) {
        throw new Error(
            `지원하지 않는 데이터 분류입니다: ${categoryKey}`,
        )
    }

    if (categoryCache.has(categoryKey)) {
        return categoryCache.get(categoryKey)
    }

    if (inFlightRequests.has(categoryKey)) {
        return inFlightRequests.get(categoryKey)
    }

    const request = fetchJsonFile(source)
        .then((data) => {
            const items = data.items
                .map((rawPlace) => normalizePlace(rawPlace, source))
                .filter((place) => place.id)

            const result = Object.freeze({
                key: source.key,
                label: source.label,
                contentTypeId: source.contentTypeId,
                sourceFileName: source.fileName,

                declaredTotal: Number(data.total ?? source.total),
                actualTotal: items.length,

                items: Object.freeze(items),
            })

            categoryCache.set(categoryKey, result)

            return result
        })
        .finally(() => {
            inFlightRequests.delete(categoryKey)
        })

    inFlightRequests.set(categoryKey, request)

    return request
}

export const loadAllPlaceCategories = async () => {
    const settledResults = await Promise.allSettled(
        SEOUL_DATA_FILES.map((source) =>
            loadPlaceCategory(source.key),
        ),
    )

    const places = []
    const categories = []
    const errors = []

    settledResults.forEach((result, index) => {
        const source = SEOUL_DATA_FILES[index]

        if (result.status === 'fulfilled') {
            categories.push(result.value)
            places.push(...result.value.items)
            return
        }

        errors.push({
            key: source.key,
            label: source.label,
            fileName: source.fileName,
            message:
                result.reason instanceof Error
                    ? result.reason.message
                    : `${source.label} 데이터를 불러오지 못했습니다.`,
        })
    })

    return {
        places,
        categories,
        errors,
    }
}

const findPlaceInCache = (placeId) => {
    for (const category of categoryCache.values()) {
        const place = category.items.find(
            (item) => item.id === placeId,
        )

        if (place) {
            return place
        }
    }

    return null
}

export const findPlaceById = async (
    placeId,
    preferredCategoryKey = '',
) => {
    const normalizedId = String(placeId ?? '').trim()

    if (!normalizedId) {
        return {
            place: null,
            errors: [],
        }
    }

    const cachedPlace = findPlaceInCache(normalizedId)

    if (cachedPlace) {
        return {
            place: cachedPlace,
            errors: [],
        }
    }

    const categoryKeys = SEOUL_DATA_FILES.map(
        (source) => source.key,
    )

    const orderedCategoryKeys =
        preferredCategoryKey &&
            categoryKeys.includes(preferredCategoryKey)
            ? [
                preferredCategoryKey,
                ...categoryKeys.filter(
                    (key) => key !== preferredCategoryKey,
                ),
            ]
            : categoryKeys

    const errors = []

    for (const categoryKey of orderedCategoryKeys) {
        try {
            const category = await loadPlaceCategory(categoryKey)

            const place = category.items.find(
                (item) => item.id === normalizedId,
            )

            if (place) {
                return {
                    place,
                    errors,
                }
            }
        } catch (error) {
            errors.push({
                key: categoryKey,
                message:
                    error instanceof Error
                        ? error.message
                        : '데이터를 불러오지 못했습니다.',
            })
        }
    }

    return {
        place: null,
        errors,
    }
}

export const getCachedPlaceCategory = (categoryKey) => {
    return categoryCache.get(categoryKey) ?? null
}

export const clearSeoulDataCache = () => {
    categoryCache.clear()
    inFlightRequests.clear()
}