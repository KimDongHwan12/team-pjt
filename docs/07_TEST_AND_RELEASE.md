# 테스트와 릴리스

## 1. 자동 품질 게이트

```bash
npm run lint
npm run test
npm run build
```

성공 기준:

- ESLint 오류·경고 0
- Vitest 실패 0
- production build 성공

`npm run preview`로 빌드 결과도 확인합니다.

```bash
npm run preview
```

## 2. 기능 회귀 테스트

### 앱·라우터

- `/` 접속
- 메뉴 이동
- 존재하지 않는 URL → 404 화면
- `/places/<id>`에서 새로고침
- `/board/<id>`에서 새로고침
- 브라우저 뒤로가기·앞으로가기

### 데이터

- 7개 JSON 로딩
- 총 6,518건 기준 확인
- 일부 파일 누락 시 오류 메시지
- 이미지 없는 장소 fallback
- 주소 없는 장소
- 좌표가 서울 범위 밖인 장소의 지도 제외

### 장소

- 제목 검색
- 주소 검색
- 카테고리 필터
- 검색+필터 동시 적용
- 페이지 이동
- 상세·관련 장소

### 추천

- 30분 1곳
- 60분 2곳
- 90분 3곳
- 현재 위치 허용
- 현재 위치 거부
- 후보 부족
- 다른 코스
- 별점 반영 후 결과 안정성

### 게시판

- 작성
- 새로고침 후 유지
- 상세 조회수
- 수정 성공
- 비밀번호 불일치
- 삭제 성공
- 검색·카테고리·페이지네이션
- 손상된 localStorage 데이터

### 별점

- 1점·5점
- 0점·6점 거부
- 장소별 분리
- 평균·개수
- 의견 길이 제한
- localStorage 쓰기 실패

### 챗봇

- OpenAI 키 없음 → 로컬 fallback
- 정상 응답
- timeout
- JSON 파싱 실패
- 후보에 없는 ID 반환
- 게시판 비밀번호가 요청에 포함되지 않음
- 대화 기록 복원

### 지도

- 최초 진입에서 한 번에 로딩
- 페이지 이동 후 재진입
- 빠른 라우트 이동
- 재시도 버튼 여러 번 클릭
- 잘못된 키
- 허용되지 않은 도메인
- 느린 네트워크
- 모바일에서 컨테이너 높이
- 마커 클릭·장소 이동

## 3. Netlify 설정

일반 설정:

```text
Build command: npm run build
Publish directory: dist
```

SPA fallback:

```text
/* /index.html 200
```

`public/_redirects`에 넣으면 빌드 시 `dist/_redirects`로 복사됩니다.

Netlify 환경변수:

```text
VITE_OPENAI_API_KEY
VITE_OPENAI_MODEL
VITE_KAKAO_MAP_JAVASCRIPT_KEY
```

환경변수 변경 후에는 재배포합니다.

## 4. 릴리스 절차

1. 모든 feature MR을 `develop`에 병합
2. `develop` 최신 pull
3. 의존성 설치
4. lint/test/build
5. preview 직접 테스트
6. `develop → master` MR
7. 배포 완료 확인
8. 배포 URL에서 회귀 테스트
9. 태그 또는 릴리스 노트
10. 알려진 제한사항 기록

## 5. 릴리스 노트 형식

```markdown
## v0.x.x — YYYY-MM-DD

### 추가
- ...

### 수정
- ...

### 변경
- ...

### 알려진 제한사항
- ...

### 검증
- npm run lint
- npm run test
- npm run build
- 배포 URL 회귀 테스트
```
