import { normalizeSearchText } from './text'

const SEOUL_COORDINATE_BOUNDS = Object.freeze({
    minLongitude: 126.7,
    maxLongitude: 127.3,
    minLatitude: 37.4,
    maxLatitude: 37.75,
})

const cleanText = (value) => {
    return String(value ?? '').trim()
}

const parseCoordinate = (value) => {
    const coordinate = Number.parseFloat(value)

    return Number.isFinite(coordinate) ? coordinate : null
}

const normalizeImageUrl = (value) => {
    const imageUrl = cleanText(value)

    if (!imageUrl) {
        return ''
    }

    /*
     * 여행코스 데이터 일부는 http 주소를 사용합니다.
     * HTTPS 배포 환경의 혼합 콘텐츠 차단을 막기 위해
     * 화면에서 사용하는 URL만 https로 변환합니다.
     * 원본 JSON 파일은 수정하지 않습니다.
     */
    if (imageUrl.startsWith('http://tong.visitkorea.or.kr')) {
        return imageUrl.replace(
            'http://tong.visitkorea.or.kr',
            'https://tong.visitkorea.or.kr',
        )
    }

    return imageUrl
}

const isCoordinateInSeoul = (longitude, latitude) => {
    if (longitude === null || latitude === null) {
        return false
    }

    return (
        longitude >= SEOUL_COORDINATE_BOUNDS.minLongitude &&
        longitude <= SEOUL_COORDINATE_BOUNDS.maxLongitude &&
        latitude >= SEOUL_COORDINATE_BOUNDS.minLatitude &&
        latitude <= SEOUL_COORDINATE_BOUNDS.maxLatitude
    )
}

export const formatTourApiDate = (value) => {
    const dateValue = cleanText(value)

    if (dateValue.length < 8) {
        return ''
    }

    const year = dateValue.slice(0, 4)
    const month = dateValue.slice(4, 6)
    const day = dateValue.slice(6, 8)

    return `${year}.${month}.${day}`
}

export const normalizePlace = (rawPlace, source) => {
    const longitude = parseCoordinate(rawPlace.mapx)
    const latitude = parseCoordinate(rawPlace.mapy)

    const addr1 = cleanText(rawPlace.addr1)
    const addr2 = cleanText(rawPlace.addr2)
    const address = [addr1, addr2].filter(Boolean).join(' ')

    const title = cleanText(rawPlace.title) || '이름 없는 장소'
    const telephone = cleanText(rawPlace.tel)
    const zipcode = cleanText(rawPlace.zipcode)

    const imageUrl = normalizeImageUrl(
        rawPlace.firstimage2 || rawPlace.firstimage,
    )

    const originalImageUrl = normalizeImageUrl(rawPlace.firstimage)

    const searchText = normalizeSearchText(
        [
            title,
            address,
            telephone,
            zipcode,
            source.label,
            rawPlace.lclsSystm1,
            rawPlace.lclsSystm2,
            rawPlace.lclsSystm3,
        ]
            .filter(Boolean)
            .join(' '),
    )

    return Object.freeze({
        id: cleanText(rawPlace.contentid),

        contentTypeId:
            cleanText(rawPlace.contenttypeid) || source.contentTypeId,

        typeKey: source.key,
        typeLabel: source.label,

        title,

        addr1,
        addr2,
        address,
        zipcode,
        telephone,

        longitude,
        latitude,

        hasCoordinate: longitude !== null && latitude !== null,
        isCoordinateInSeoul: isCoordinateInSeoul(longitude, latitude),

        imageUrl,
        originalImageUrl,

        copyrightType: cleanText(rawPlace.cpyrhtDivCd),

        createdAt: cleanText(rawPlace.createdtime),
        modifiedAt: cleanText(rawPlace.modifiedtime),

        categoryLarge: cleanText(
            rawPlace.lclsSystm1 || rawPlace.cat1,
        ),

        categoryMiddle: cleanText(
            rawPlace.lclsSystm2 || rawPlace.cat2,
        ),

        categorySmall: cleanText(
            rawPlace.lclsSystm3 || rawPlace.cat3,
        ),

        sourceFileName: source.fileName,
        searchText,
    })
}