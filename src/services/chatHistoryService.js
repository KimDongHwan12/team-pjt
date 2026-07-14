import {
    CHAT_MAX_MESSAGES,
    CHAT_STARTER_MESSAGE,
    CHAT_STORAGE_KEY,
} from '../constants/chat'

const createMessageId = () => {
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

const normalizePlaceReference = (place) => {
    if (!place || typeof place !== 'object') {
        return null
    }

    const id = String(place.id ?? '').trim()
    const title = String(place.title ?? '').trim()
    const typeKey = String(
        place.typeKey ?? '',
    ).trim()

    if (!id || !title || !typeKey) {
        return null
    }

    return {
        id,
        title,
        typeKey,
        typeLabel: String(
            place.typeLabel ?? '',
        ).trim(),
        address: String(
            place.address ?? '',
        ).trim(),
    }
}

const normalizeBoardPostReference = (post) => {
    if (!post || typeof post !== 'object') {
        return null
    }

    const id = String(post.id ?? '').trim()
    const title = String(post.title ?? '').trim()

    if (!id || !title) {
        return null
    }

    return {
        id,
        title,
        category: String(
            post.category ?? '',
        ).trim(),
    }
}

const normalizeChatMessage = (message) => {
    if (!message || typeof message !== 'object') {
        return null
    }

    const id = String(message.id ?? '').trim()
    const role = String(message.role ?? '').trim()
    const text = String(message.text ?? '').trim()

    if (
        !id ||
        !text ||
        ![
            'user',
            'assistant',
        ].includes(role)
    ) {
        return null
    }

    return {
        id,
        role,
        text,
        createdAt: String(
            message.createdAt ?? '',
        ).trim(),
        provider:
            message.provider === 'openai'
                ? 'openai'
                : 'local',
        places: (
            Array.isArray(message.places)
                ? message.places
                : []
        )
            .map(normalizePlaceReference)
            .filter(Boolean),
        boardPosts: (
            Array.isArray(message.boardPosts)
                ? message.boardPosts
                : []
        )
            .map(normalizeBoardPostReference)
            .filter(Boolean),
        notice: String(
            message.notice ?? '',
        ).trim(),
    }
}

const getStarterMessage = () => ({
    ...CHAT_STARTER_MESSAGE,
    createdAt: new Date().toISOString(),
})

export const createChatMessage = ({
    role,
    text,
    provider = 'local',
    places = [],
    boardPosts = [],
    notice = '',
}) => {
    return normalizeChatMessage({
        id: createMessageId(),
        role,
        text,
        provider,
        places,
        boardPosts,
        notice,
        createdAt: new Date().toISOString(),
    })
}

export const getStoredChatMessages = () => {
    if (typeof window === 'undefined') {
        return [
            getStarterMessage(),
        ]
    }

    const storedValue =
        window.localStorage.getItem(
            CHAT_STORAGE_KEY,
        )

    if (!storedValue) {
        return [
            getStarterMessage(),
        ]
    }

    try {
        const parsedValue = JSON.parse(storedValue)

        if (!Array.isArray(parsedValue)) {
            return [
                getStarterMessage(),
            ]
        }

        const messages = parsedValue
            .map(normalizeChatMessage)
            .filter(Boolean)
            .slice(-CHAT_MAX_MESSAGES)

        return messages.length
            ? messages
            : [
                getStarterMessage(),
            ]
    } catch (error) {
        console.error(
            '채팅 기록을 읽지 못했습니다.',
            error,
        )

        return [
            getStarterMessage(),
        ]
    }
}

export const saveChatMessages = (messages) => {
    if (typeof window === 'undefined') {
        return
    }

    const normalizedMessages = (
        Array.isArray(messages)
            ? messages
            : []
    )
        .map(normalizeChatMessage)
        .filter(Boolean)
        .slice(-CHAT_MAX_MESSAGES)

    try {
        window.localStorage.setItem(
            CHAT_STORAGE_KEY,
            JSON.stringify(normalizedMessages),
        )
    } catch (error) {
        console.error(
            '채팅 기록을 저장하지 못했습니다.',
            error,
        )
    }
}

export const clearStoredChatMessages = () => {
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem(
            CHAT_STORAGE_KEY,
        )
    }

    return [
        getStarterMessage(),
    ]
}