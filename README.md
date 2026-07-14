# LocalHub 초기 환경설정

LocalHub는 **Vue.js 3 + Vite** 기반의 프론트엔드 SPA 프로젝트입니다.

별도의 백엔드 서버 없이 실행하며, 지역 정보는 프로젝트 내부의 JSON 파일을 사용합니다.

## 1. 프로젝트 가져오기

```bash
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
cd team-pjt
```

## 2. 의존성 설치

```bash
npm install
```

## 3. 환경변수 설정

프로젝트 루트에 `.env` 파일을 생성합니다.

```env
VITE_OPENAI_API_KEY=발급받은_API_키
```

Vue 코드에서는 다음과 같이 사용합니다.

```javascript
const apiKey = import.meta.env.VITE_OPENAI_API_KEY
```

> `.env` 파일은 Git에 올리지 않습니다.  
> `VITE_`로 시작하는 값은 브라우저에 노출될 수 있으므로 사용량이 제한된 API 키를 사용합니다.

## 4. 개발 서버 실행

```bash
npm run dev
```

실행 후 다음 주소로 접속합니다.

```text
http://localhost:5173
```

## 5. JSON 데이터 사용

제공받은 JSON 파일은 `public/data` 폴더에 저장합니다.

```text
public/
└── data/
    ├── attractions.json
    ├── festivals.json
    └── accommodations.json
```

Vue에서는 다음과 같이 불러옵니다.

```javascript
const response = await fetch('/data/attractions.json')
const data = await response.json()
```

## 6. 프로젝트 빌드

```bash
npm run build
```

빌드 결과는 `dist` 폴더에 생성됩니다.

빌드 결과를 로컬에서 확인하려면 다음 명령어를 실행합니다.

```bash
npm run preview
```

## 7. Git 제외 파일

`.gitignore`에 다음 내용을 포함합니다.

```gitignore
node_modules/
dist/
.env
.env.local
```

## 주요 명령어

| 명령어 | 설명 |
|---|---|
| `npm install` | 의존성 설치 |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 배포용 파일 생성 |
| `npm run preview` | 빌드 결과 확인 |

## 주의사항

- Node.js가 설치되어 있어야 합니다.
- 프로젝트를 처음 받은 경우 반드시 `npm install`을 실행합니다.
- 지역 정보는 제공된 JSON 파일을 사용합니다.
- 별도의 백엔드 서버를 사용하지 않습니다.
- 게시글 데이터는 브라우저의 `localStorage`에 저장합니다.
- `.env` 파일은 Git 저장소에 포함하지 않습니다.