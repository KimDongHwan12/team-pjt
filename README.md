# LocalHub 초기 환경설정

이 문서는 LocalHub 프로젝트를 처음 내려받은 팀원이 개발 환경을 설정하고 실행하기 위한 안내서입니다.

## 1. 사전 준비

다음 프로그램을 설치합니다.

- Node.js
- npm
- Git
- Visual Studio Code

설치 여부를 확인합니다.

```bash
node -v
npm -v
git --version
```

버전 정보가 출력되면 정상적으로 설치된 상태입니다.

---

## 2. 프로젝트 가져오기

프로젝트를 저장할 폴더에서 다음 명령어를 실행합니다.

```bash
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
```

프로젝트 폴더로 이동합니다.

```bash
cd team-pjt
```

VS Code로 프로젝트를 엽니다.

```bash
code .
```

---

## 3. 의존성 설치

프로젝트를 처음 내려받은 경우 다음 명령어를 실행합니다.

```bash
npm install
```

이 명령어는 `package.json`에 등록된 Vue 및 관련 라이브러리를 설치합니다.

설치가 완료되면 `node_modules` 폴더가 생성됩니다.

> `node_modules` 폴더는 Git 저장소에 올리지 않습니다.

---

## 4. 환경변수 설정

프로젝트 루트에 `.env.example` 파일이 있다면 이를 복사하여 `.env` 파일을 생성합니다.

### Git Bash, macOS, Linux

```bash
cp .env.example .env
```

### Windows 명령 프롬프트

```cmd
copy .env.example .env
```

생성한 `.env` 파일에 발급받은 OpenAI API 키를 입력합니다.

```env
VITE_OPENAI_API_KEY=발급받은_API_키
```

Vue 코드에서는 다음과 같이 환경변수를 사용할 수 있습니다.

```javascript
const apiKey = import.meta.env.VITE_OPENAI_API_KEY
```

주의사항:

- Vite에서 사용하는 환경변수는 `VITE_`로 시작해야 합니다.
- `.env` 파일은 Git에 올리지 않습니다.
- `VITE_` 환경변수는 브라우저에서 노출될 수 있으므로 사용량이 제한된 API 키를 사용합니다.

---

## 5. JSON 데이터 확인

제공받은 지역 정보 JSON 파일은 `public/data` 폴더에 저장합니다.

```text
public/
└── data/
    ├── attractions.json
    ├── festivals.json
    └── accommodations.json
```

Vue에서는 다음과 같이 JSON 파일을 불러옵니다.

```javascript
const response = await fetch('/data/attractions.json')
const data = await response.json()
```

별도의 백엔드 서버 없이 프론트엔드에서 JSON 파일을 직접 사용합니다.

---

## 6. 개발 서버 실행

다음 명령어를 실행합니다.

```bash
npm run dev
```

터미널에 표시된 주소로 접속합니다.

기본 주소:

```text
http://localhost:5173
```

개발 서버를 종료하려면 터미널에서 다음 키를 누릅니다.

```text
Ctrl + C
```

---

## 7. 작업 시작 전 최신 코드 가져오기

팀 프로젝트 작업을 시작하기 전에 최신 코드를 가져옵니다.

```bash
git pull origin master
```

기능별 브랜치를 사용하는 경우 새 브랜치를 생성합니다.

```bash
git checkout -b feature/기능명
```

예시:

```bash
git checkout -b feature/board
```

---

## 8. 변경 내용 저장

작업한 파일을 확인합니다.

```bash
git status
```

변경 파일을 추가합니다.

```bash
git add .
```

커밋합니다.

```bash
git commit -m "feat: 작업 내용"
```

원격 저장소에 올립니다.

```bash
git push -u origin 브랜치명
```

예시:

```bash
git push -u origin feature/board
```

---

## 9. 배포 전 빌드 확인

프로젝트가 정상적으로 빌드되는지 확인합니다.

```bash
npm run build
```

빌드 결과는 `dist` 폴더에 생성됩니다.

빌드 결과를 로컬에서 확인합니다.

```bash
npm run preview
```

---

## 10. 전체 진행 순서

프로젝트를 처음 내려받은 팀원은 다음 순서로 진행합니다.

```bash
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
cd team-pjt
npm install
cp .env.example .env
npm run dev
```

Windows 명령 프롬프트에서는 다음 명령어를 사용합니다.

```cmd
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
cd team-pjt
npm install
copy .env.example .env
npm run dev
```

---

## 11. 주요 명령어

| 명령어 | 설명 |
|---|---|
| `npm install` | 프로젝트 의존성 설치 |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 배포용 파일 생성 |
| `npm run preview` | 빌드 결과 확인 |
| `git pull origin master` | 최신 코드 가져오기 |
| `git status` | 변경 파일 확인 |
| `git add .` | 변경 파일 추가 |
| `git commit -m "메시지"` | 변경 내용 커밋 |
| `git push` | 원격 저장소에 업로드 |

---

## 12. 문제 해결

### `npm` 명령어를 찾을 수 없는 경우

Node.js가 설치되어 있는지 확인합니다.

```bash
node -v
npm -v
```

### 패키지 관련 오류가 발생하는 경우

기존 의존성을 삭제한 후 다시 설치합니다.

```bash
rm -rf node_modules package-lock.json
npm install
```

Windows 명령 프롬프트:

```cmd
rmdir /s /q node_modules
del package-lock.json
npm install
```

### 환경변수가 적용되지 않는 경우

`.env` 파일을 수정한 후 개발 서버를 종료하고 다시 실행합니다.

```bash
npm run dev
```

### JSON 파일을 찾을 수 없는 경우

JSON 파일이 다음 위치에 있는지 확인합니다.

```text
public/data/
```

파일을 불러올 때는 `/data/파일명.json` 형식을 사용합니다.

---

## 13. 주의사항

- `.env` 파일을 Git 저장소에 올리지 않습니다.
- `node_modules`와 `dist` 폴더를 Git에 올리지 않습니다.
- 프로젝트를 처음 받은 경우 반드시 `npm install`을 실행합니다.
- 작업 전 `git pull`로 최신 코드를 가져옵니다.
- 제공받은 JSON 파일은 `public/data` 폴더에서 관리합니다.
- 별도의 백엔드 서버를 사용하지 않습니다.
- 게시글 데이터는 브라우저의 `localStorage`에 저장됩니다.