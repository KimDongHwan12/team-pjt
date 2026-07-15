# 15분 온보딩

## 1. 프로젝트 한 문장

사용자의 남은 시간에 맞춰 서울 공공데이터 장소를 추천하고, 장소 탐색·커뮤니티·별점·챗봇·지도를 제공하는 Vue 3 정적 SPA입니다.

## 2. 5분: 실행

```bash
git clone <GITLAB_REPOSITORY_URL>
cd <PROJECT_DIRECTORY>
npm install
cp .env.example .env
npm run dev
```

지도와 챗봇을 확인하려면 `.env`에 팀에서 발급한 제한 키를 입력합니다.

```dotenv
VITE_OPENAI_API_KEY=
VITE_OPENAI_MODEL=gpt-5-mini
VITE_KAKAO_MAP_JAVASCRIPT_KEY=
```

## 3. 5분: 구조 파악

```text
src/
├─ pages/          라우트 단위 화면
├─ components/     재사용 UI
├─ services/       JSON, 추천, 게시판, 별점, 챗봇
├─ constants/      파일명, 저장 키, 제한값
├─ utils/          정규화, 거리, 날짜, 텍스트
├─ router/         URL과 페이지 연결
├─ layouts/        공통 화면 틀
└─ assets/styles/  전역 스타일

public/
├─ data/seoul/     원본 JSON 7개
└─ _redirects      Netlify SPA 새로고침 대응
```

## 4. 3분: 기능별 진입점

| 작업 | 첫 확인 파일 |
|---|---|
| 홈 UI | `src/pages/HomePage.vue` |
| 공통 헤더·레이아웃 | `src/layouts/DefaultLayout.vue` |
| 장소 목록 | `src/pages/PlacesPage.vue` |
| 장소 상세 | `src/pages/PlaceDetailPage.vue` |
| 추천 | `src/pages/RecommendPage.vue`, `src/services/recommendationService.js` |
| 게시판 | `src/services/boardService.js`, `src/pages/Board*.vue` |
| 별점 | `src/services/ratingService.js` |
| 챗봇 | `src/services/chatService.js`, `openAiChatService.js` |
| 지도 | `src/components/map/KakaoMap.vue` 또는 현재 map 컴포넌트 |
| 라우트 | `src/router/index.js` |
| 데이터 파일명 | `src/constants/dataFiles.js` |

## 5. 2분: 첫 브랜치

```bash
git switch develop
git pull origin develop
git switch -c docs/onboarding-check
```

작은 문구나 테스트 한 건처럼 범위가 분명한 작업으로 시작합니다.

## 합류 즉시 확인할 사항

- 현재 기본 브랜치 이름이 `master`인지 `main`인지
- `develop`이 최신인지
- Netlify가 어느 브랜치를 배포하는지
- 지도 구현이 Kakao Maps로 완전히 전환되었는지
- `leaflet`, `pinia`가 실제 사용 중인지
- `.env`가 `.gitignore`에 포함되어 있는지
- GitLab 변수와 Netlify 변수가 동일한 이름인지
- 최신 `npm run lint/test/build` 결과
