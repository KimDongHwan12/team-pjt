import {
    BOARD_CATEGORY_MAP,
    BOARD_CHANGED_EVENT,
    BOARD_LIMITS,
    BOARD_STORAGE_KEY,
} from '../constants/board'

const createBoardError = (code, message) => {
    const error = new Error(message)

    error.code = code

    return error
}

const createPostId = () => {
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

const notifyBoardChanged = () => {
    if (typeof window === 'undefined') {
        return
    }

    window.dispatchEvent(
        new Event(BOARD_CHANGED_EVENT),
    )
}

const normalizeStoredPost = (post) => {
    if (!post || typeof post !== 'object') {
        return null
    }

    const id = String(post.id ?? '').trim()
    const title = String(post.title ?? '').trim()
    const content = String(post.content ?? '').trim()
    const password = String(post.password ?? '')
    const createdAt = String(post.createdAt ?? '')
    const updatedAt = String(
        post.updatedAt ?? post.createdAt ?? '',
    )

    const category =
        BOARD_CATEGORY_MAP[post.category]
            ? post.category
            : 'review'

    if (
        !id ||
        !title ||
        !content ||
        !password ||
        !createdAt
    ) {
        return null
    }

    return {
        id,
        category,
        title,
        content,
        password,
        createdAt,
        updatedAt,
        viewCount: Number.isFinite(post.viewCount)
            ? Math.max(0, post.viewCount)
            : 0,
    }
}

const readStoredPosts = () => {
    if (typeof window === 'undefined') {
        return []
    }

    const storedValue = window.localStorage.getItem(
        BOARD_STORAGE_KEY,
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
            .map(normalizeStoredPost)
            .filter(Boolean)
    } catch (error) {
        console.error(
            '게시판 localStorage 데이터를 읽지 못했습니다.',
            error,
        )

        return []
    }
}

const writeStoredPosts = (posts) => {
    if (typeof window === 'undefined') {
        throw createBoardError(
            'STORAGE_UNAVAILABLE',
            '브라우저 저장소를 사용할 수 없습니다.',
        )
    }

    try {
        window.localStorage.setItem(
            BOARD_STORAGE_KEY,
            JSON.stringify(posts),
        )

        notifyBoardChanged()
    } catch (error) {
        console.error(
            '게시판 데이터를 저장하지 못했습니다.',
            error,
        )

        throw createBoardError(
            'STORAGE_WRITE_FAILED',
            '게시글을 브라우저에 저장하지 못했습니다.',
        )
    }
}

const toPublicPost = (post) => {
    if (!post) {
        return null
    }

    const {
        password,
        ...publicPost
    } = post

    return {
        ...publicPost,
    }
}

const normalizePostInput = (
    input,
    {
        requirePassword = true,
    } = {},
) => {
    const category = String(
        input.category ?? '',
    ).trim()

    const title = String(input.title ?? '').trim()
    const content = String(
        input.content ?? '',
    ).trim()

    const password = String(
        input.password ?? '',
    ).trim()

    if (!BOARD_CATEGORY_MAP[category]) {
        throw createBoardError(
            'INVALID_CATEGORY',
            '게시글 분류를 선택해 주세요.',
        )
    }

    if (
        title.length <
        BOARD_LIMITS.titleMinLength
    ) {
        throw createBoardError(
            'TITLE_TOO_SHORT',
            `제목은 ${BOARD_LIMITS.titleMinLength}자 이상 입력해 주세요.`,
        )
    }

    if (
        title.length >
        BOARD_LIMITS.titleMaxLength
    ) {
        throw createBoardError(
            'TITLE_TOO_LONG',
            `제목은 ${BOARD_LIMITS.titleMaxLength}자 이하로 입력해 주세요.`,
        )
    }

    if (
        content.length <
        BOARD_LIMITS.contentMinLength
    ) {
        throw createBoardError(
            'CONTENT_TOO_SHORT',
            `내용은 ${BOARD_LIMITS.contentMinLength}자 이상 입력해 주세요.`,
        )
    }

    if (
        content.length >
        BOARD_LIMITS.contentMaxLength
    ) {
        throw createBoardError(
            'CONTENT_TOO_LONG',
            `내용은 ${BOARD_LIMITS.contentMaxLength}자 이하로 입력해 주세요.`,
        )
    }

    if (requirePassword) {
        if (
            password.length <
            BOARD_LIMITS.passwordMinLength
        ) {
            throw createBoardError(
                'PASSWORD_TOO_SHORT',
                `비밀번호는 ${BOARD_LIMITS.passwordMinLength}자 이상 입력해 주세요.`,
            )
        }

        if (
            password.length >
            BOARD_LIMITS.passwordMaxLength
        ) {
            throw createBoardError(
                'PASSWORD_TOO_LONG',
                `비밀번호는 ${BOARD_LIMITS.passwordMaxLength}자 이하로 입력해 주세요.`,
            )
        }
    }

    return {
        category,
        title,
        content,
        password,
    }
}

export const getBoardPosts = () => {
    return readStoredPosts()
        .sort((firstPost, secondPost) => {
            return (
                new Date(secondPost.createdAt).getTime() -
                new Date(firstPost.createdAt).getTime()
            )
        })
        .map(toPublicPost)
}

export const getBoardPostById = (postId) => {
    const normalizedPostId = String(
        postId ?? '',
    ).trim()

    const post = readStoredPosts().find(
        (storedPost) =>
            storedPost.id === normalizedPostId,
    )

    return toPublicPost(post)
}

export const createBoardPost = (input) => {
    const normalizedInput =
        normalizePostInput(input)

    const posts = readStoredPosts()
    const now = new Date().toISOString()

    const newPost = {
        id: createPostId(),
        category: normalizedInput.category,
        title: normalizedInput.title,
        content: normalizedInput.content,
        password: normalizedInput.password,
        createdAt: now,
        updatedAt: now,
        viewCount: 0,
    }

    writeStoredPosts([
        newPost,
        ...posts,
    ])

    return toPublicPost(newPost)
}

export const increaseBoardPostView = (
    postId,
) => {
    const posts = readStoredPosts()

    const postIndex = posts.findIndex(
        (post) => post.id === postId,
    )

    if (postIndex < 0) {
        return null
    }

    const updatedPost = {
        ...posts[postIndex],
        viewCount:
            posts[postIndex].viewCount + 1,
    }

    posts[postIndex] = updatedPost

    writeStoredPosts(posts)

    return toPublicPost(updatedPost)
}

export const updateBoardPost = (
    postId,
    input,
) => {
    const normalizedInput =
        normalizePostInput(input)

    const posts = readStoredPosts()

    const postIndex = posts.findIndex(
        (post) => post.id === postId,
    )

    if (postIndex < 0) {
        throw createBoardError(
            'POST_NOT_FOUND',
            '수정할 게시글을 찾을 수 없습니다.',
        )
    }

    const storedPost = posts[postIndex]

    if (
        storedPost.password !==
        normalizedInput.password
    ) {
        throw createBoardError(
            'PASSWORD_MISMATCH',
            '게시글 비밀번호가 일치하지 않습니다.',
        )
    }

    const updatedPost = {
        ...storedPost,
        category: normalizedInput.category,
        title: normalizedInput.title,
        content: normalizedInput.content,
        updatedAt: new Date().toISOString(),
    }

    posts[postIndex] = updatedPost

    writeStoredPosts(posts)

    return toPublicPost(updatedPost)
}

export const verifyBoardPostPassword = (
  postId,
  password,
) => {
  const normalizedPostId = String(
    postId ?? '',
  ).trim()

  const normalizedPassword = String(
    password ?? '',
  ).trim()

  const posts = readStoredPosts()

  const storedPost = posts.find((post) => {
    return post.id === normalizedPostId
  })

  if (!storedPost) {
    throw createBoardError(
      'POST_NOT_FOUND',
      '게시글을 찾을 수 없습니다.',
    )
  }

  if (
    storedPost.password !==
    normalizedPassword
  ) {
    throw createBoardError(
      'PASSWORD_MISMATCH',
      '게시글 비밀번호가 일치하지 않습니다.',
    )
  }

  return true
}

export const deleteBoardPost = (
    postId,
    password,
) => {
    const normalizedPassword = String(
        password ?? '',
    ).trim()

    const posts = readStoredPosts()

    const postIndex = posts.findIndex(
        (post) => post.id === postId,
    )

    if (postIndex < 0) {
        throw createBoardError(
            'POST_NOT_FOUND',
            '삭제할 게시글을 찾을 수 없습니다.',
        )
    }

    if (
        posts[postIndex].password !==
        normalizedPassword
    ) {
        throw createBoardError(
            'PASSWORD_MISMATCH',
            '게시글 비밀번호가 일치하지 않습니다.',
        )
    }

    const deletedPost = posts[postIndex]

    posts.splice(postIndex, 1)

    writeStoredPosts(posts)

    return toPublicPost(deletedPost)
}