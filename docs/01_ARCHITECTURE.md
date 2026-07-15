# 아키텍처

## 1. 핵심 제약

- Vue 3 + Vite 정적 SPA
- 별도 백엔드·DB 없음
- 서울 관광 JSON을 브라우저에서 직접 로딩
- 게시글·별점·채팅 기록은 localStorage
- OpenAI API를 프론트엔드에서 직접 호출
- Netlify 배포
- 일부 데이터/API/지도 실패 시 앱 전체가 중단되지 않아야 함

## 2. 계층

```text
사용자
  ↓
Vue Router / Pages
  ↓
Components
  ↓
Services
  ↓
Constants / Utils
  ↓
public JSON · localStorage · OpenAI · Kakao Maps
```

### Pages

라우트 파라미터와 화면 상태를 읽고 컴포넌트를 조합합니다.

해야 하는 일:

- URL query·params 읽기
- 로딩·오류·빈 상태 표시
- 서비스 호출 시점 제어
- 하위 컴포넌트 props/events 연결

피해야 하는 일:

- localStorage 직접 CRUD
- OpenAI request 본문 직접 작성
- 데이터 정규화 규칙 중복
- 지도 SDK script 중복 삽입

### Components

입력·출력·사용자 이벤트를 담당합니다. 재사용 가능한 작은 단위로 유지합니다.

### Services

프로젝트의 기능 중심입니다.

- `seoulDataService.js`: JSON 로딩·캐시·부분 실패 처리
- `recommendationService.js`: 후보 점수·코스 구성
- `boardService.js`: 게시판 localStorage 저장소
- `ratingService.js`: 별점 저장·집계
- `chatContextService.js`: 질문에 맞는 후보 추출
- `openAiChatService.js`: Responses API 호출·응답 검증
- `chatService.js`: OpenAI와 로컬 fallback 조합
- `chatHistoryService.js`: 채팅 기록 저장

서비스는 UI 문구보다 데이터 계약과 오류 코드를 우선합니다.

### Utils

부작용 없는 계산을 둡니다.

- 텍스트 정규화
- 장소 정규화
- 위경도·서울 범위 검증
- Haversine 거리
- 날짜 표시

### Constants

여러 파일이 공유하는 값입니다.

- 데이터 파일명·카테고리
- localStorage 키
- 입력 길이 제한
- 이벤트 이름
- 지도 기본 좌표
- 챗봇 후보 개수

## 3. 데이터 경계

### 원본 공공데이터

읽기 전용입니다.

```text
public/data/seoul/*.json
```

원본 필드:

```text
contentid, contenttypeid, title, addr1, addr2,
mapx, mapy, firstimage, firstimage2, tel ...
```

`mapx`와 `mapy`는 문자열이므로 정규화 단계에서 숫자로 변환합니다.

### 정규화 장소

화면과 추천은 원본 객체를 직접 사용하지 않고 공통 장소 모델을 사용합니다.

예상 필드:

```js
{
  id,
  title,
  typeKey,
  typeLabel,
  address,
  telephone,
  imageUrl,
  thumbnailUrl,
  longitude,
  latitude,
  hasCoordinate,
  sourceFileName
}
```

필드명을 변경하면 장소 목록·상세·추천·지도·챗봇을 함께 검토합니다.

### 사용자 데이터

원본 관광 데이터와 섞지 않습니다.

- 게시글
- 별점
- 채팅 기록
- 추천 점수
- 예상 거리·시간

## 4. 캐시와 실패 처리

`seoulDataService`는 카테고리별 메모리 캐시와 진행 중 Promise 캐시를 사용합니다.

목표:

- 같은 JSON 중복 요청 방지
- 여러 화면의 동시 요청 합치기
- 일부 파일 실패 시 정상 카테고리는 계속 표시
- 사용자에게 실패 파일과 재시도 수단 제공

## 5. 상태 관리

현재 구조에서는 서비스 모듈과 Vue 로컬 상태가 중심입니다. `pinia`가 설치되어 있더라도 실제 사용 여부를 확인한 뒤 결정합니다.

Pinia 도입 기준:

- 동일 상태를 3개 이상의 독립 화면이 동시에 수정
- 지도·추천·챗봇 간 복잡한 양방향 동기화
- 액션 로그와 DevTools 추적이 필요

단순히 “설치되어 있다”는 이유로 전역 상태를 옮기지 않습니다.

## 6. 변경 원칙

1. UI 변경은 서비스 데이터 계약을 깨지 않습니다.
2. 서비스 변경 시 호출 페이지와 테스트를 함께 수정합니다.
3. 원본 JSON 필드를 화면마다 새로 해석하지 않습니다.
4. 신규 외부 API는 서비스 어댑터 한 곳에서만 호출합니다.
5. fallback 없는 외부 API 기능은 필수 흐름을 막지 않습니다.
6. 새 localStorage 구조는 버전이 포함된 키를 사용합니다.
7. 지도 SDK 로더는 앱 전체에서 하나의 Promise를 공유합니다.
