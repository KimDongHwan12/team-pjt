const dateTimeFormatter = new Intl.DateTimeFormat(
    'ko-KR',
    {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    },
)

const shortDateFormatter = new Intl.DateTimeFormat(
    'ko-KR',
    {
        month: '2-digit',
        day: '2-digit',
    },
)

export const formatDateTime = (value) => {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return '날짜 정보 없음'
    }

    return dateTimeFormatter.format(date)
}

export const formatShortDate = (value) => {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return ''
    }

    return shortDateFormatter.format(date)
}