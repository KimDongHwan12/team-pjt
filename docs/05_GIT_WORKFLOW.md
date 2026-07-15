# GitLab 작업 흐름

## 1. 브랜치

```text
master  : 배포 가능한 안정 버전
develop : 기능 통합
feature : 새 기능
fix     : 버그 수정
docs    : 문서
chore   : 설정·의존성
```

프로젝트가 `main`을 사용하는 경우 문서의 `master`를 `main`으로 읽습니다.

## 2. 새 작업

```bash
git switch develop
git pull origin develop
git switch -c feature/kakao-map-stability
```

## 3. 작업 저장

전체 파일을 무조건 `git add .` 하지 않고 먼저 확인합니다.

```bash
git status
git diff
git add src/components/map/KakaoMap.vue
git add docs/08_TROUBLESHOOTING.md
git commit -m "fix: 카카오 지도 SDK 로딩 안정화"
git push -u origin feature/kakao-map-stability
```

## 4. MR 크기

권장:

- 1가지 목적
- 리뷰 가능한 파일 수
- UI와 로직 변경 구분
- 설정 파일 변경 이유 명시
- 데이터 원본 미포함

피해야 할 MR:

- 지도 수정 + 전체 CSS 포맷 + 추천 알고리즘 변경
- 의존성 변경 이유 없는 lockfile 전체 갱신
- 기능과 무관한 파일명 일괄 변경

## 5. 최신 develop 반영

```bash
git switch develop
git pull origin develop
git switch feature/kakao-map-stability
git merge develop
```

팀이 rebase 방식을 합의한 경우에만 rebase를 사용합니다. 초보 팀 협업에서는 merge가 이력 이해와 복구가 쉽습니다.

## 6. Merge Request 흐름

```text
feature → develop
```

검토자 최소 1명이 다음을 확인합니다.

- 요구 기능과 일치
- 변경 범위 적절
- 키·`.env` 없음
- lint/test/build
- 직접 확인 절차
- 모바일·오류 상태
- 문서 갱신

통합 완료:

```text
develop → master
```

최종 통합 MR은 Netlify 배포와 deep route 새로고침까지 확인합니다.

## 7. 삭제된 브랜치 정리

```bash
git switch develop
git pull origin develop
git branch -d feature/kakao-map-stability
git fetch --prune
```

## 8. 금지 명령

팀 합의 없이 사용하지 않습니다.

```bash
git push --force
git reset --hard origin/develop
git clean -fd
```

실행 전 변경사항이 사라지는지 반드시 확인합니다.
