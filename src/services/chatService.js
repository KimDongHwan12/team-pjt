import {
    buildChatContext,
} from './chatContextService'

import {
    isOpenAiConfigured,
    requestOpenAiChat,
} from './openAiChatService'

const RECOMMENDATION_KEYWORDS = [
    '추천',
    '가볼',
    '어디',
    '코스',
    '장소',
    '명소',
]

const BOARD_KEYWORDS = [
    '게시글',
    '게시판',
    '커뮤니티',
    '후기',
    '질문',
]

const includesKeyword = (
    normalizedQuestion,
    keywords,
) => {
    return keywords.some((keyword) => {
        return normalizedQuestion.includes(
            keyword,
        )
    })
}

const validateReferences = (
    requestedIds,
    candidates,
) => {
    const candidateMap = new Map(
        candidates.map((candidate) => [
            String(candidate.id),
            candidate,
        ]),
    )

    const validReferences = []
    const invalidIds = []

    requestedIds.forEach((requestedId) => {
        const normalizedId =
            String(requestedId)

        const candidate =
            candidateMap.get(normalizedId)

        if (candidate) {
            if (
                !validReferences.some(
                    (reference) =>
                        reference.id === candidate.id,
                )
            ) {
                validReferences.push(candidate)
            }
        } else {
            invalidIds.push(normalizedId)
        }
    })

    return {
        validReferences,
        invalidIds,
    }
}

const createFallbackReply = (
    context,
    {
        notice,
    },
) => {
    const answerParts = []

    if (context.limitations.length) {
        answerParts.push(
            context.limitations.join(' '),
        )
    }

    const isBoardQuestion =
        includesKeyword(
            context.normalizedQuestion,
            BOARD_KEYWORDS,
        )

    if (
        isBoardQuestion &&
        context.boardPosts.length
    ) {
        answerParts.push(
            `커뮤니티에서 질문과 관련된 게시글 ${context.boardPosts.length}건을 찾았습니다. 아래 게시글을 선택하면 상세 내용을 볼 수 있습니다.`,
        )
    }

    if (context.places.length) {
        const placeNames = context.places
            .slice(0, 3)
            .map((place) => place.title)
            .join(', ')

        answerParts.push(
            `현재 연결된 서울 데이터에서는 ${placeNames} 등이 질문과 관련된 장소로 검색되었습니다. 아래 장소 링크에서 주소와 상세 정보를 확인해 주세요.`,
        )
    }

    if (
        !context.places.length &&
        !context.boardPosts.length
    ) {
        answerParts.push(
            '질문과 일치하는 장소나 게시글을 찾지 못했습니다. 장소명, 지역명 또는 관광지·문화시설·축제·쇼핑 같은 관심 분야를 입력해 주세요.',
        )
    }

    if (context.dataErrors.length) {
        answerParts.push(
            '일부 서울 데이터 파일을 불러오지 못해 정상적으로 읽은 데이터만 사용했습니다.',
        )
    }

    return {
        text: answerParts.join('\n\n'),
        provider: 'local',
        places: context.places.slice(0, 3),
        boardPosts:
            isBoardQuestion
                ? context.boardPosts.slice(0, 3)
                : [],
        notice,
    }
}

export const createChatReply = async ({
    question,
    history = [],
}) => {
    const context =
        await buildChatContext(question)

    if (!isOpenAiConfigured()) {
        return createFallbackReply(
            context,
            {
                notice:
                    'OpenAI API 키가 설정되지 않아 서울 데이터 로컬 검색 결과로 답변했습니다.',
            },
        )
    }

    try {
        const aiReply =
            await requestOpenAiChat({
                question,
                history,
                context,
            })

        const placeValidation =
            validateReferences(
                aiReply.placeIds,
                context.places,
            )

        const boardValidation =
            validateReferences(
                aiReply.boardPostIds,
                context.boardPosts,
            )

        const isRecommendationQuestion =
            includesKeyword(
                context.normalizedQuestion,
                RECOMMENDATION_KEYWORDS,
            )

        const places =
            placeValidation.validReferences.length
                ? placeValidation.validReferences
                : isRecommendationQuestion
                    ? context.places.slice(0, 3)
                    : []

        const hasInvalidReferences =
            placeValidation.invalidIds.length >
            0 ||
            boardValidation.invalidIds.length >
            0

        return {
            text: aiReply.answer,
            provider: 'openai',
            places,
            boardPosts:
                boardValidation.validReferences,
            notice: hasInvalidReferences
                ? 'AI가 반환한 참조 중 현재 서비스 데이터에 존재하지 않는 항목은 화면에서 제외했습니다.'
                : '',
        }
    } catch (error) {
        console.error(
            'OpenAI 챗봇 호출 실패:',
            error,
        )

        return createFallbackReply(
            context,
            {
                notice: [
                    'AI 연결에 실패해 서울 데이터 로컬 검색 결과로 전환했습니다.',
                    error instanceof Error
                        ? error.message
                        : '',
                ]
                    .filter(Boolean)
                    .join(' '),
            },
        )
    }
}