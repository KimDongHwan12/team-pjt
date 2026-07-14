const EARTH_RADIUS_KM = 6371

const toRadians = (degree) => {
    return (degree * Math.PI) / 180
}

export const calculateDistanceKm = (
    latitude1,
    longitude1,
    latitude2,
    longitude2,
) => {
    const coordinates = [
        latitude1,
        longitude1,
        latitude2,
        longitude2,
    ]

    if (
        coordinates.some(
            (coordinate) => !Number.isFinite(coordinate),
        )
    ) {
        return null
    }

    const latitudeDifference = toRadians(
        latitude2 - latitude1,
    )

    const longitudeDifference = toRadians(
        longitude2 - longitude1,
    )

    const startLatitude = toRadians(latitude1)
    const endLatitude = toRadians(latitude2)

    const haversine =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(startLatitude) *
        Math.cos(endLatitude) *
        Math.sin(longitudeDifference / 2) ** 2

    const centralAngle =
        2 *
        Math.atan2(
            Math.sqrt(haversine),
            Math.sqrt(1 - haversine),
        )

    return EARTH_RADIUS_KM * centralAngle
}

export const formatDistance = (distanceKm) => {
    if (!Number.isFinite(distanceKm)) {
        return ''
    }

    if (distanceKm < 1) {
        return `${Math.round(distanceKm * 1000)}m`
    }

    return `${distanceKm.toFixed(1)}km`
}