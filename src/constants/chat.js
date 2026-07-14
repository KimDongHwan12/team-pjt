export const CHAT_STORAGE_KEY =
    'teumsae-seoul:chat-messages:v1'

export const CHAT_MAX_MESSAGES = 30
export const CHAT_MAX_INPUT_LENGTH = 400

export const CHAT_PLACE_CANDIDATE_LIMIT = 8
export const CHAT_BOARD_CANDIDATE_LIMIT = 5

export const CHAT_STARTER_MESSAGE = Object.freeze({
    id: 'chat-welcome-message',
    role: 'assistant',
    text:
        '안녕하세요. 서울 장소와 커뮤니티 게시글을 찾아드리는 30·60·90 안내 챗봇입니다. 장소명, 지역명 또는 관심 분야를 입력해 보세요.',
    createdAt: '',
    provider: 'local',
    places: [],
    boardPosts: [],
    notice: '',
})

export const CHAT_SUGGESTED_QUESTIONS = Object.freeze([
    '서울숲과 비슷한 산책 장소를 추천해줘',
    '서울 문화시설을 추천해줘',
    '축제 장소를 알려줘',
    '커뮤니티에서 서울숲 후기를 찾아줘',
])