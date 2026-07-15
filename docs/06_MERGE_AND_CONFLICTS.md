# 머지와 충돌 대응

## 1. 충돌을 줄이는 역할 분리

| 영역 | 주 담당 예 |
|---|---|
| 홈·공통 UI | 팀원 A |
| 장소·추천·지도 | 팀원 B |
| 게시판·별점·챗봇 | 팀원 C |
| router·package·전역 CSS·배포 | 통합 담당 또는 사전 합의 |

같은 시간에 같은 공용 파일을 수정하지 않습니다.

## 2. 공용 파일 충돌 예방

수정 전 팀 채널 메시지 예:

```text
[공용 파일 수정 예정]
목적: 지도 페이지 라우트 추가
파일: src/router/index.js, src/layouts/DefaultLayout.vue
예상 종료: 오늘 작업 세션 내
다른 작업자는 해당 파일 수정 전 알려주세요.
```

## 3. 충돌 확인

```bash
git status
```

충돌 표시:

```text
<<<<<<< HEAD
내 브랜치 내용
=======
develop 내용
>>>>>>> develop
```

표시 세 줄을 모두 제거하고 최종 코드만 남깁니다.

## 4. 해결 순서

1. 양쪽 변경의 목적을 확인합니다.
2. 한쪽을 무조건 선택하지 않습니다.
3. import 중복·누락을 정리합니다.
4. 라우트 순서를 확인합니다.
5. CSS 선택자 중복을 확인합니다.
6. package와 lockfile이 일치하는지 확인합니다.
7. lint/test/build를 실행합니다.
8. 충돌 해결 커밋을 만듭니다.

```bash
git add <conflict-file>
git commit -m "merge: develop 충돌 해결"
git push
```

## 5. 파일별 주의

### `src/router/index.js`

- 상대경로
- 동적 라우트 순서
- `/board/write`가 `/board/:id`보다 앞인지
- catch-all이 마지막인지
- 페이지 파일명 대소문자

### `package.json` / `package-lock.json`

직접 lockfile을 손으로 합치지 않는 것이 안전합니다.

1. `package.json` 의존성을 의도대로 정리
2. lockfile 충돌 해결 또는 재생성
3. `npm install`
4. 변경 내용을 검토
5. 빌드

### 전역 CSS

양쪽 스타일을 그대로 이어 붙이면 중복 우선순위 문제가 생깁니다.

- 동일 선택자 검색
- import 순서 확인
- 토큰 중복 제거
- 한 화면만 깨지는지 모바일까지 확인

### `KakaoMap.vue`

- SDK script가 두 번 삽입되지 않는지
- timeout과 retry timer가 중복되지 않는지
- unmount 후 상태를 갱신하지 않는지
- props default가 local constant를 참조하지 않는지

### 데이터 상수

코드 경로와 실제 `public/data/seoul` 파일명이 정확히 일치해야 합니다.

## 6. 충돌 해결 취소

```bash
git merge --abort
```

변경을 잃을 수 있는 명령을 실행하기 전에 `git status`와 백업 브랜치를 확인합니다.

```bash
git branch backup/<name>
```
