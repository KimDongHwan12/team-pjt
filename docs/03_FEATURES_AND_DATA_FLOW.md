# 기능과 데이터 흐름

## 1. 장소 데이터

```text
public/data/seoul/*.json
        ↓ fetch
seoulDataService
        ↓ validate + normalize
공통 Place 모델
        ├─ PlacesPage
        ├─ PlaceDetailPage
        ├─ recommendationService
        ├─ KakaoMap
        └─ chatContextService
```

### 로딩 단계

1. `dataFiles.js`에서 카테고리와 경로를 가져옵니다.
2. `fetch(..., { cache: 'force-cache' })`로 JSON을 읽습니다.
3. 최상위 객체와 `items` 배열을 검증합니다.
4. `placeNormalizer`에서 좌표·주소·이미지를 정규화합니다.
5. 카테고리별 결과를 메모리 캐시에 저장합니다.
6. 일부 파일 실패는 `errors`에 모으고 정상 파일은 계속 제공합니다.

## 2. 장소 탐색

```text
검색어 + 카테고리 + 페이지
            ↓
normalized place 배열 필터
            ↓
페이지네이션
            ↓
PlaceCard
```

검색 시 제목과 주소를 공통 텍스트 정규화 함수로 처리합니다.

## 3. 추천

입력:

- 30·60·90분
- 관심 카테고리
- 현재 위치 또는 위치 없음
- 추천 변형값

처리:

1. 서울 장소 전체와 별점 요약을 읽습니다.
2. 선택 카테고리, 데이터 품질, 위치 거리, 변형값으로 점수를 계산합니다.
3. 시간별 장소 수와 장소 간 최대 거리를 적용합니다.
4. 후보가 부족하면 장소를 만들어내지 않고 조건 완화 안내를 표시합니다.

추천 결과는 앱 내부 규칙이며 실제 운영시간·휴무일·입장료·교통 상황을 보장하지 않습니다.

## 4. 게시판

```text
BoardForm
   ↓ validation
boardService
   ↓ localStorage
변경 이벤트
   ↓
목록/상세 화면 갱신
```

게시글 비밀번호는 저장되지만 공개 객체에서는 제외합니다.

권한 확인은 프론트엔드 비교뿐입니다. 실제 인증이 아닙니다.

## 5. 별점

```text
PlaceRatingPanel
   ↓
ratingService
   ↓ localStorage
요약 계산
   ├─ PlaceCard
   ├─ PlaceDetailPage
   └─ recommendationService
```

추천 점수에서 별점 기여도는 최대 10점입니다.

## 6. 챗봇

챗봇은 전체 6,518건을 그대로 API에 보내지 않습니다.

1. 질문을 정규화합니다.
2. 관광지·문화·축제·쇼핑 등 키워드를 추출합니다.
3. 관련 장소와 게시글 후보 개수를 제한합니다.
4. 후보만 OpenAI에 전달합니다.
5. 응답은 `answer`, `placeIds`, `boardPostIds` JSON으로 받습니다.
6. 반환 ID가 후보에 실제 존재하는지 검증합니다.
7. 없는 ID는 버리고 사용자에게 검증된 참조만 제공합니다.
8. API 실패 시 로컬 검색 결과로 fallback합니다.

운영시간·가격·행사일 등 후보에 없는 사실을 추정하지 않습니다.

## 7. 지도

```text
Place 모델
   ↓ 유효 좌표 필터
Kakao SDK 단일 로더
   ↓
Map + Marker
   ↓
마커 클릭/선택 이벤트
   ↓
장소 카드 또는 상세 링크
```

지도 실패 시 장소 목록·추천 카드가 계속 사용 가능해야 합니다.

지도 SDK 로더는 다음 상태를 구분합니다.

- 키 미설정
- script 로딩 중
- SDK 준비 완료
- timeout
- 도메인/키 오류
- 컨테이너 크기 0
- 컴포넌트 unmount

## 8. localStorage 계약

| 기능 | 키 | 공유 범위 |
|---|---|---|
| 게시판 | `teumsae-seoul:board-posts:v1` | 현재 브라우저 |
| 별점 | `teumsae-seoul-ratings-v1` | 현재 브라우저 |
| 챗봇 | `constants/chat.js`의 버전 키 | 현재 브라우저 |

저장 구조를 바꾸면 새 버전 키 또는 마이그레이션을 추가합니다.
