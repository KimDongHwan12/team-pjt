const OPENAI_RESPONSES_ENDPOINT =
    'https://api.openai.com/v1/responses'

const DEFAULT_OPENAI_MODEL =
    'gpt-5-mini'

const REQUEST_TIMEOUT_MS = 20000

const DEVELOPER_INSTRUCTIONS = `
당신은 "30·60·90 | 서울 틈새 여행" 서비스의 서울 지역 정보 안내 챗봇입니다.

반드시 다음 규칙을 지키세요.

1. 답변은 한국어로 작성합니다.
2. 입력에 제공된 장소 후보와 게시글 후보만 사용합니다.
3. 후보에 없는 장소, 게시글 또는 사실을 새로 만들지 않습니다.
4. 운영시간, 휴무일, 입장료, 예약 가능 여부, 행사 날짜가 제공되지 않았다면 추정하지 않습니다.
5. 정보가 없으면 확인할 수 없다고 명확하게 말합니다.
6. 장소를 추천할 때 간단한 이유를 설명합니다.
7. JSON 이외의 텍스트나 마크다운 코드 블록을 출력하지 않습니다.

반환 형식은 반드시 다음 JSON 구조여야 합니다.

{
  "answer": "사용자에게 보여줄 답변",
  "placeIds": ["후보에 존재하는 장소 ID"],
  "boardPostIds": ["후보에 존재하는 게시글 ID"]
}
`.trim()

const getApiKey = () => {
    return String(
        import.meta.env.VITE_OPENAI_API_KEY ??
        '',
    ).trim()
}

export const getOpenAiModel = () => {
    return String(
        import.meta.env.VITE_OPENAI_MODEL ??
        DEFAULT_OPENAI_MODEL,
    ).trim()
}

export const isOpenAiConfigured = () => {
    return Boolean(getApiKey())
}

const extractResponseText = (payload) => {
    if (
        typeof payload?.output_text ===
        'string'
    ) {
        return payload.output_text.trim()
    }

    const textParts = []

    const outputItems = Array.isArray(
        payload?.output,
    )
        ? payload.output
        : []

    outputItems.forEach((outputItem) => {
        const contentItems = Array.isArray(
            outputItem?.content,
        )
            ? outputItem.content
            : []

        contentItems.forEach((contentItem) => {
            if (
                contentItem?.type ===
                'output_text' &&
                typeof contentItem.text ===
                'string'
            ) {
                textParts.push(contentItem.text)
            }
        })
    })

    return textParts.join('\n').trim()
}

const removeCodeFence = (text) => {
    return String(text ?? '')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim()
}

const parseAssistantJson = (text) => {
    const normalizedText =
        removeCodeFence(text)

    let parsedValue

    try {
        parsedValue = JSON.parse(
            normalizedText,
        )
    } catch {
        throw new Error(
            'AI 응답을 JSON 형식으로 해석하지 못했습니다.',
        )
    }

    const answer = String(
        parsedValue?.answer ?? '',
    ).trim()

    if (!answer) {
        throw new Error(
            'AI 응답에 답변 내용이 없습니다.',
        )
    }

    return {
        answer,
        placeIds: (
            Array.isArray(
                parsedValue.placeIds,
            )
                ? parsedValue.placeIds
                : []
        )
            .map((id) => String(id).trim())
            .filter(Boolean),
        boardPostIds: (
            Array.isArray(
                parsedValue.boardPostIds,
            )
                ? parsedValue.boardPostIds
                : []
        )
            .map((id) => String(id).trim())
            .filter(Boolean),
    }
}

const createApiErrorMessage = (
    response,
    payload,
) => {
    const apiMessage = String(
        payload?.error?.message ?? '',
    ).trim()

    if (response.status === 401) {
        return 'OpenAI API 키가 올바르지 않거나 사용할 수 없습니다.'
    }

    if (response.status === 429) {
        return 'OpenAI API 사용량 또는 요청 한도를 초과했습니다.'
    }

    if (response.status >= 500) {
        return 'OpenAI API 서버가 일시적으로 응답하지 않습니다.'
    }

    return (
        apiMessage ||
        `OpenAI API 요청에 실패했습니다. HTTP ${response.status}`
    )
}

const createModelContext = (context) => {
    return {
        places: context.places.map(
            (place) => ({
                id: place.id,
                title: place.title,
                type: place.typeLabel,
                address:
                    place.address ||
                    '주소 정보 없음',
                telephone:
                    place.telephone ||
                    '전화 정보 없음',
            }),
        ),

        boardPosts:
            context.boardPosts.map((post) => ({
                id: post.id,
                title: post.title,
                excerpt: post.excerpt,
            })),

        limitations: context.limitations,
    }
}

const createHistoryInput = (history) => {
    return (
        Array.isArray(history)
            ? history
            : []
    )
        .filter((message) => {
            return (
                [
                    'user',
                    'assistant',
                ].includes(message.role) &&
                message.text
            )
        })
        .slice(-6)
        .map((message) => ({
            role: message.role,
            content: String(
                message.text,
            ).slice(0, 800),
        }))
}

export const requestOpenAiChat = async ({
    question,
    history,
    context,
}) => {
    const apiKey = getApiKey()

    if (!apiKey) {
        throw new Error(
            'OpenAI API 키가 설정되지 않았습니다.',
        )
    }

    const controller =
        new AbortController()

    const timeoutId = window.setTimeout(
        () => {
            controller.abort()
        },
        REQUEST_TIMEOUT_MS,
    )

    try {
        const response = await fetch(
            OPENAI_RESPONSES_ENDPOINT,
            {
                method: 'POST',

                headers: {
                    'Content-Type':
                        'application/json',
                    Authorization:
                        `Bearer ${apiKey}`,
                },

                signal: controller.signal,

                body: JSON.stringify({
                    model: getOpenAiModel(),
                    store: false,
                    max_output_tokens: 700,

                    input: [
                        {
                            role: 'developer',
                            content:
                                DEVELOPER_INSTRUCTIONS,
                        },

                        ...createHistoryInput(
                            history,
                        ),

                        {
                            role: 'user',

                            content: [
                                `사용자 질문: ${question}`,
                                '',
                                '검색된 서비스 데이터:',
                                JSON.stringify(
                                    createModelContext(
                                        context,
                                    ),
                                    null,
                                    2,
                                ),
                            ].join('\n'),
                        },
                    ],
                }),
            },
        )

        let payload = null

        try {
            payload = await response.json()
        } catch {
            payload = null
        }

        if (!response.ok) {
            throw new Error(
                createApiErrorMessage(
                    response,
                    payload,
                ),
            )
        }

        const responseText =
            extractResponseText(payload)

        if (!responseText) {
            throw new Error(
                'OpenAI API가 빈 응답을 반환했습니다.',
            )
        }

        return parseAssistantJson(
            responseText,
        )
    } catch (error) {
        if (error?.name === 'AbortError') {
            throw new Error(
                'OpenAI API 응답 시간이 초과되었습니다.',
            )
        }

        throw error
    } finally {
        window.clearTimeout(timeoutId)
    }
}