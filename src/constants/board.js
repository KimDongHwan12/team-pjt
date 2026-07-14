export const BOARD_STORAGE_KEY =
    'teumsae-seoul:board-posts:v1'

export const BOARD_CHANGED_EVENT =
    'teumsae-seoul:board-changed'

export const BOARD_PAGE_SIZE = 8

export const BOARD_LIMITS = Object.freeze({
    titleMinLength: 2,
    titleMaxLength: 80,
    contentMinLength: 10,
    contentMaxLength: 3000,
    passwordMinLength: 4,
    passwordMaxLength: 20,
})

export const BOARD_CATEGORIES = Object.freeze([
    {
        value: 'review',
        label: '방문 후기',
    },
    {
        value: 'tip',
        label: '지역 정보',
    },
    {
        value: 'question',
        label: '질문',
    },
    {
        value: 'companion',
        label: '동행 모집',
    },
])

export const BOARD_CATEGORY_MAP = Object.freeze(
    Object.fromEntries(
        BOARD_CATEGORIES.map((category) => [
            category.value,
            category,
        ]),
    ),
)

export const getBoardCategoryLabel = (categoryValue) => {
    return (
        BOARD_CATEGORY_MAP[categoryValue]?.label ??
        '기타'
    )
}