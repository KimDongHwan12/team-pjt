# 인수인계 및 마감 체크리스트

## 저장소

- [ ] 최신 브랜치와 커밋 해시 기록
- [ ] GitLab 저장소 URL 기록
- [ ] 기본 브랜치 확인
- [ ] develop 보호 규칙 확인
- [ ] 열린 MR과 미병합 브랜치 정리
- [ ] 작업 중인 파일과 담당자 기록
- [ ] 실제 키가 Git에 없는지 확인
- [ ] `.env.example` 최신화
- [ ] 문서 링크 정상

## 실행

- [ ] Node 지원 버전 기록
- [ ] `npm install`
- [ ] `npm run dev`
- [ ] `npm run lint`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] `npm run preview`

## 기능

- [ ] 홈
- [ ] 장소 목록·검색·필터
- [ ] 장소 상세
- [ ] 추천 30·60·90
- [ ] 위치 권한 거부 fallback
- [ ] 게시판 CRUD
- [ ] 비밀번호 불일치 처리
- [ ] 별점
- [ ] 챗봇 로컬 fallback
- [ ] OpenAI 연결
- [ ] 지도 최초 로딩
- [ ] 지도 재진입·재시도
- [ ] 모바일

## 데이터

- [ ] JSON 7개
- [ ] 총 6,518건
- [ ] 코드 상수와 파일명 일치
- [ ] 원본 데이터 미수정
- [ ] 음식점 미포함 고지
- [ ] 출처·라이선스 표시
- [ ] 이미지 fallback

## 배포

- [ ] Netlify 저장소 연동
- [ ] build command
- [ ] publish directory
- [ ] 환경변수
- [ ] Kakao 허용 도메인
- [ ] `_redirects`
- [ ] root URL
- [ ] deep route 새로고침
- [ ] 모바일 실기기
- [ ] 최종 배포 URL 문서 반영

## 알려진 이슈

아래 형식으로 남깁니다.

```markdown
### 이슈 제목

- 상태: 진행 중 / 우회 가능 / 해결
- 영향: 어떤 사용자 흐름에 영향이 있는가
- 재현: 단계
- 원인 추정: 확인된 사실과 추정을 구분
- 임시 대응:
- 관련 파일:
- 담당:
- 다음 작업:
```

현재 우선 확인 이슈:

- [ ] Kakao Maps 최초 로딩 timeout 및 재시도 의존 현상
- [ ] `KakaoMap.vue`의 `defineProps` 기본값 hoisting 오류 재발 여부
- [ ] 지도 SDK 단일 loader 적용 여부
- [ ] Leaflet 의존성 잔존과 실제 사용 여부
- [ ] 라우터 상대 import 경로
- [ ] 최신 테스트 파일 import 경로
- [ ] 문서의 저장 키와 실제 constants 일치
