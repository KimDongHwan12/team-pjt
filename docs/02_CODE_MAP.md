# 코드 맵

> 아래는 현재까지 확인된 구현 파일과 기능 경계입니다. 실제 브랜치에서 `find src -maxdepth 4 -type f` 또는 VS Code 탐색기로 최종 확인합니다.

## 1. 앱 진입·라우트

| 파일 | 역할 | 수정 시 영향 |
|---|---|---|
| `src/main.js` | Vue 앱 생성, Router 등록, 전역 CSS | 앱 전체 |
| `src/App.vue` | 최상위 컴포넌트 | 앱 전체 |
| `src/router/index.js` | URL ↔ 페이지 연결 | 내비게이션, deep link |
| `src/layouts/DefaultLayout.vue` | 헤더·본문·푸터·챗봇 배치 | 모든 페이지 |
| `index.html` | 메타데이터·마운트 지점 | SEO, 앱 시작 |
| `public/_redirects` | Netlify SPA fallback | 새로고침 404 |

현재 알려진 라우트:

```text
/
/recommend
/places
/places/:id
/board
/board/write
/board/:id/edit
/board/:id
/data-sources
/about
/:pathMatch(.*)*
```

라우터 import 상대경로는 파일 위치를 기준으로 확인합니다. `src/router/index.js`에서 페이지를 가져오면 일반적으로 `../pages/...`입니다.

## 2. 홈·공통 UI

```text
src/components/common/AppHeader.vue
src/components/common/CategoryNavigation.vue
src/components/common/DashboardCard.vue
src/components/common/SectionHeader.vue

src/components/home/HomeDataSummary.vue
src/components/home/HomeExplorePanel.vue
src/components/home/HomePopularPlaces.vue
src/components/home/HomeRecentBoard.vue
src/components/home/HomeRecommendationPanel.vue

src/pages/HomePage.vue
src/assets/styles/design-system.css
src/assets/styles/dashboard.css
src/assets/styles/main.css
```

전역 CSS 수정은 충돌 위험이 큽니다. 컴포넌트 한 곳의 스타일이라면 scoped CSS를 우선합니다.

## 3. 서울 데이터·장소

```text
src/constants/dataFiles.js
src/services/seoulDataService.js
src/utils/placeNormalizer.js
src/utils/text.js
src/components/place/PlaceImage.vue
src/components/place/PlaceCard.vue
src/components/place/PaginationControls.vue
src/pages/PlacesPage.vue
src/pages/PlaceDetailPage.vue
public/images/place-placeholder.svg
public/data/seoul/*.json
```

변경 연결:

- 파일명 변경 → `dataFiles.js`, 배포 파일, 직접 URL 테스트
- 정규화 필드 변경 → 모든 Place 컴포넌트, 추천, 지도, 챗봇
- 검색 규칙 변경 → 장소 목록과 챗봇 문맥 검색 비교
- 이미지 fallback 변경 → 목록·상세·추천 카드 모두 확인

## 4. 추천

```text
src/utils/distance.js
src/services/recommendationService.js
src/components/recommend/RecommendationPlaceCard.vue
src/pages/RecommendPage.vue
```

핵심 규칙:

- 30분: 1곳
- 60분: 2곳
- 90분: 3곳
- 현재 위치가 있으면 거리 점수 반영
- 장소 이미지·주소·전화·좌표 품질 반영
- 브라우저 별점은 최대 10점 반영
- 실제 운영시간·휴무·도로 경로는 반영하지 않음

추천 정책 변경 시 테스트와 화면의 한계 고지를 함께 변경합니다.

## 5. 익명 게시판

```text
src/constants/board.js
src/utils/date.js
src/services/boardService.js
src/components/board/BoardForm.vue
src/components/board/PasswordDialog.vue
src/pages/BoardPage.vue
src/pages/BoardWritePage.vue
src/pages/BoardDetailPage.vue
src/pages/BoardEditPage.vue
```

저장 키:

```text
teumsae-seoul:board-posts:v1
```

`boardService` 외부로 password를 반환하지 않는지 확인합니다. UI에서 localStorage를 직접 읽지 않습니다.

## 6. 별점

```text
src/constants/ratings.js
src/services/ratingService.js
src/components/rating/StarRatingInput.vue
src/components/rating/RatingSummary.vue
src/components/rating/PlaceRatingPanel.vue
src/services/__tests__/ratingService.spec.js
```

저장 키:

```text
teumsae-seoul-ratings-v1
```

별점은 장소 카드·상세·추천 점수에 영향을 줍니다.

## 7. 챗봇

```text
src/constants/chat.js
src/services/chatContextService.js
src/services/openAiChatService.js
src/services/chatService.js
src/services/chatHistoryService.js
src/components/chatbot/*
```

흐름:

```text
질문
→ 키워드·카테고리 분석
→ 장소/게시글 후보 제한
→ OpenAI 요청
→ JSON 응답 파싱
→ 후보 ID 검증
→ 화면 표시
```

OpenAI 실패 또는 키 미설정 시 로컬 fallback이 동작해야 합니다.

## 8. 지도

현재 대화·환경변수 기준으로 Kakao Maps 작업이 진행되었습니다.

예상 핵심 파일:

```text
src/components/map/KakaoMap.vue
src/services 또는 utils의 Kakao SDK loader
지도 사용 페이지 또는 컴포넌트
```

작업 전 확인:

```bash
git grep "KakaoMap"
git grep "kakao.maps"
git grep "leaflet"
git grep "VITE_KAKAO_MAP_JAVASCRIPT_KEY"
```

Leaflet 제거 여부는 검색 결과와 빌드 확인 후 별도 MR에서 결정합니다.

## 9. 설정·품질

```text
package.json
package-lock.json
vite.config.js
eslint.config.js
.env.example
.gitignore
public/_redirects
```

현재 스크립트:

```bash
npm run dev
npm run build
npm run preview
npm run lint
npm run test
npm run test:watch
```
