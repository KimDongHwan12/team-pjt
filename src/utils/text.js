export const normalizeSearchText = (value) => {
    return String(value ?? '')
        .normalize('NFKC')
        .toLocaleLowerCase('ko-KR')
        .replace(/\s+/g, ' ')
        .trim()
}

export const includesSearchKeyword = (target, keyword) => {
    const normalizedKeyword = normalizeSearchText(keyword)

    if (!normalizedKeyword) {
        return true
    }

    return normalizeSearchText(target).includes(normalizedKeyword)
}