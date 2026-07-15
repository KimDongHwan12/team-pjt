# 문제 해결

## 1. `defineProps()`가 로컬 변수를 참조할 수 없음

오류 예:

```text
[@vue/compiler-sfc] defineProps() in <script setup>
cannot reference locally declared variables
```

원인:

`defineProps()` 매크로는 컴파일 시 모듈 영역으로 끌어올려집니다. 같은 `<script setup>`에서 선언한 로컬 상수를 props의 `default`에 참조하면 빌드가 실패합니다.

문제 패턴:

```vue
<script setup>
const SEOUL_DEFAULT_CENTER = {
  lat: 37.5665,
  lng: 126.978,
}

defineProps({
  center: {
    type: Object,
    default: () => ({
      ...SEOUL_DEFAULT_CENTER,
    }),
  },
})
</script>
```

해결 A — 기본값을 팩토리 안에 직접 작성:

```vue
<script setup>
defineProps({
  center: {
    type: Object,
    default: () => ({
      lat: 37.5665,
      lng: 126.978,
    }),
  },
})
</script>
```

해결 B — 별도 상수 모듈에서 import:

```js
// src/constants/map.js
export const SEOUL_DEFAULT_CENTER = Object.freeze({
  lat: 37.5665,
  lng: 126.978,
})
```

```vue
<script setup>
import { SEOUL_DEFAULT_CENTER } from '../../constants/map'

defineProps({
  center: {
    type: Object,
    default: () => ({ ...SEOUL_DEFAULT_CENTER }),
  },
})
</script>
```

수정 후:

```bash
npm run lint
npm run test
npm run build
```

## 2. 지도 첫 로딩은 실패하고 재시도 시 성공

가능한 원인:

- Kakao SDK script가 중복 삽입됨
- SDK의 `onload`와 `kakao.maps.load()` 순서 경쟁
- timeout이 너무 짧음
- 여러 컴포넌트가 서로 다른 loader를 실행
- 이전 실패 script가 DOM에 남음
- 컨테이너의 높이·너비가 0
- 도메인 등록 또는 JavaScript 키 문제
- 라우트 전환 중 unmount 후 콜백 실행
- 개발 모드의 빠른 재마운트

권장 구조:

- SDK loader를 컴포넌트 밖 단일 모듈로 분리
- 모듈 스코프의 shared Promise 사용
- 이미 `window.kakao?.maps`가 있으면 재사용
- script 태그는 고유 id로 한 번만 생성
- `autoload=false` 사용 시 반드시 `kakao.maps.load(callback)`
- timeout 발생 시 상태와 script를 일관되게 정리
- 재시도 시 기존 진행 Promise를 중복 생성하지 않음
- `nextTick()` 후 컨테이너 크기 확인
- unmount 플래그로 늦은 callback 무시

확인:

```js
console.log(window.kakao?.maps)
console.log(document.querySelectorAll('script[src*="dapi.kakao.com"]').length)
console.log(mapContainer.getBoundingClientRect())
```

정상 기대:

- script 개수 1
- 컨테이너 width/height > 0
- `window.kakao.maps` 존재
- 첫 진입에서 timeout 없이 완료

## 3. 지도에 “시간 초과” 표시

timeout을 늘리는 것만으로 해결하지 않습니다.

확인 순서:

1. 브라우저 Network에서 SDK 요청 상태
2. Console의 Kakao 도메인·키 오류
3. `.env` 변수명
4. 개발 서버 재시작 여부
5. Kakao Developers 허용 도메인
6. script 중복
7. 컨테이너 크기
8. 광고 차단·사내망·방화벽

`.env`를 변경한 뒤 Vite를 재시작합니다.

```bash
npm run dev
```

## 4. JSON 대신 HTML을 받아 파싱 실패

오류:

```text
Unexpected token '<', "<!doctype "... is not valid JSON
```

원인:

요청한 JSON 파일이 없어 Vite SPA fallback의 `index.html`을 받았습니다.

확인:

```bash
ls public/data/seoul
```

브라우저에서 직접 열기:

```text
http://localhost:5173/data/seoul/서울_관광지.json
```

정상:

- HTTP 200
- JSON으로 시작
- `Content-Type`이 JSON 계열
- `items` 배열 존재

코드 URL에는 `public`을 넣지 않습니다.

```js
fetch('/data/seoul/서울_관광지.json')
```

## 5. 라우터 페이지를 찾지 못함

`src/router/index.js`라면 일반적인 import는 다음과 같습니다.

```js
() => import('../pages/HomePage.vue')
```

확인:

- `./pages`와 `../pages` 혼동
- 파일명 대소문자
- `NotFoundPage` 경로
- Windows에서는 되지만 Netlify Linux에서 실패하는 대소문자 문제

## 6. Netlify에서 새로고침 404

`public/_redirects`:

```text
/* /index.html 200
```

확인:

```bash
npm run build
```

`dist/_redirects`가 생성되었는지 확인합니다.

## 7. 환경변수가 undefined

- 이름이 `VITE_`로 시작하는지
- `.env`가 프로젝트 루트인지
- Vite를 재시작했는지
- Netlify에도 같은 이름으로 설정했는지
- 코드가 `import.meta.env.VITE_...`를 사용하는지

## 8. 테스트 import 오류

오탈자 예:

```js
import { RATING_STORAGE_KEY } from '././constants/ratings'
```

실제 파일 위치를 기준으로 상대경로를 수정합니다. 테스트 파일이 `src/services/__tests__` 안인지 `src/services` 안인지에 따라 경로가 달라집니다.

## 9. 사용하지 않는 의존성 경고

현재 `pinia`, `leaflet`이 설치되어 있을 수 있습니다.

삭제 전:

```bash
git grep "from 'pinia'"
git grep "from 'leaflet'"
git grep "L."
```

정말 사용하지 않으면 별도 `chore` MR에서 제거하고 전체 빌드를 확인합니다.

## 10. localStorage 데이터 때문에 화면 오류

개발자 도구에서 해당 키를 삭제하거나 콘솔에서 실행합니다.

```js
localStorage.removeItem('teumsae-seoul:board-posts:v1')
localStorage.removeItem('teumsae-seoul-ratings-v1')
```

서비스는 손상된 JSON을 발견해도 빈 배열로 fallback하고 오류를 기록해야 합니다.
