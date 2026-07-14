# LocalHub 초기 환경설정 및 Git 브랜치 협업 가이드

이 문서는 LocalHub 프로젝트를 처음 내려받아 실행하는 방법과, 팀원별 기능 브랜치를 생성하여 협업하는 방법을 정리한 문서입니다.

LocalHub는 **Vue.js 3 + Vite 기반 프론트엔드 SPA**이며, 별도의 백엔드 서버 없이 제공된 JSON 데이터와 브라우저 `localStorage`를 사용합니다.

---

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

## 2. 프로젝트 최초 실행

### 2.1 저장소 복제

```bash
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
cd team-pjt
```

VS Code로 프로젝트를 엽니다.

```bash
code .
```

### 2.2 의존성 설치

프로젝트를 처음 내려받은 경우 다음 명령어를 실행합니다.

```bash
npm install
```

`package.json`에 등록된 Vue 및 관련 패키지가 설치되며, `node_modules` 폴더가 생성됩니다.

> `node_modules` 폴더는 Git 저장소에 올리지 않습니다.

### 2.3 환경변수 설정

프로젝트 루트에 `.env.example` 파일이 있다면 이를 복사하여 `.env` 파일을 생성합니다.

Git Bash, macOS, Linux:

```bash
cp .env.example .env
```

Windows 명령 프롬프트:

```cmd
copy .env.example .env
```

`.env` 파일에 발급받은 API 키를 입력합니다.

```env
VITE_OPENAI_API_KEY=발급받은_API_키
```

Vue 코드에서는 다음과 같이 사용합니다.

```javascript
const apiKey = import.meta.env.VITE_OPENAI_API_KEY
```

주의사항:

- Vite에서 브라우저 코드로 사용할 환경변수는 `VITE_`로 시작해야 합니다.
- `.env` 파일은 Git 저장소에 올리지 않습니다.
- `VITE_` 환경변수는 브라우저에서 노출될 수 있으므로 사용량이 제한된 API 키를 사용합니다.

### 2.4 JSON 데이터 확인

제공받은 지역 정보 JSON 파일은 일반적으로 `public/data` 폴더에서 관리합니다.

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

### 2.5 개발 서버 실행

```bash
npm run dev
```

기본 접속 주소:

```text
http://localhost:5173
```

서버를 종료하려면 터미널에서 `Ctrl + C`를 누릅니다.

### 2.6 배포 전 빌드 확인

```bash
npm run build
npm run preview
```

빌드 결과는 `dist` 폴더에 생성됩니다.

---

## 3. .gitignore 확인

프로젝트 루트의 `.gitignore`에 다음 항목이 포함되어 있는지 확인합니다.

```gitignore
node_modules/
dist/
.env
.env.local
```

`.env` 파일이 이미 Git에 추가된 경우 다음 명령어로 추적 대상에서 제거합니다.

```bash
git rm --cached .env
git commit -m "chore: 환경변수 파일 추적 제외"
```

---

## 4. 권장 브랜치 구성

```text
master
└── develop
    ├── feature/board
    ├── feature/chatbot
    ├── feature/region-data
    ├── design/common-ui
    └── fix/board-delete
```

| 브랜치 | 용도 |
|---|---|
| `master` | 최종 제출 및 배포 |
| `develop` | 팀원 작업 통합 및 테스트 |
| `feature/기능명` | 새로운 기능 개발 |
| `design/화면명` | UI 및 CSS 작업 |
| `fix/오류명` | 오류 수정 |
| `docs/문서명` | README 및 문서 작업 |
| `chore/작업명` | 설정, 패키지, 배포 작업 |

사람 이름보다 작업 내용을 기준으로 브랜치를 생성합니다.

```text
권장: feature/chatbot
비권장: feature/minsu
```

---

## 5. develop 브랜치 최초 생성

이 작업은 팀장 또는 담당자 한 명만 최초 1회 실행합니다.

```bash
git switch master
git pull origin master
git switch -c develop
git push -u origin develop
```

이후 모든 기능 개발은 `develop`을 기준으로 시작합니다.

---

## 6. 팀원별 작업 시작 순서

### 6.1 develop 브랜치 최신화

```bash
git switch develop
git pull origin develop
```

다른 팀원이 병합한 최신 코드를 반영한 뒤 기능 브랜치를 생성합니다.

### 6.2 기능 브랜치 생성

```bash
git switch -c feature/기능명
```

예시:

```bash
git switch -c feature/board
```

### 6.3 현재 브랜치 확인

```bash
git branch
```

현재 브랜치 앞에는 `*`가 표시됩니다.

```text
  develop
* feature/board
  master
```

기능 개발은 반드시 자신의 기능 브랜치에서 진행합니다.

---

## 7. 작업 후 커밋과 Push

### 7.1 변경 내용 확인

```bash
git status
```

`.env`, `node_modules`, `dist` 등 불필요한 파일이 포함되지 않았는지 확인합니다.

### 7.2 변경 파일 추가

모든 변경 파일을 추가합니다.

```bash
git add .
```

특정 파일만 추가할 수도 있습니다.

```bash
git add src/views/BoardListView.vue
```

### 7.3 커밋 생성

```bash
git commit -m "feat: 게시글 목록 기능 구현"
```

커밋 메시지 예시:

```text
feat: 게시글 작성 기능 구현
fix: 게시글 삭제 오류 수정
design: 챗봇 모바일 UI 적용
docs: 초기 환경설정 문서 작성
chore: Netlify 배포 설정
```

### 7.4 원격 브랜치에 Push

처음 Push할 때:

```bash
git push -u origin feature/board
```

이후 같은 브랜치에서는 다음 명령어만 사용합니다.

```bash
git push
```

---

## 8. GitLab Merge Request 생성

GitLab에서 Merge Request를 생성합니다.

```text
Source branch: feature/board
Target branch: develop
```

작업 흐름은 다음과 같습니다.

```text
feature 브랜치 → develop → master
```

Merge Request 설명 예시:

```md
## 작업 내용

- 게시글 목록 화면 구현
- localStorage 게시글 조회 기능 구현
- 게시글 검색 기능 구현

## 테스트 내용

- 게시글 목록 출력 확인
- 새로고침 후 데이터 유지 확인
- 모바일 화면 확인
```

다른 팀원이 기능 동작, 불필요한 파일, 환경변수 노출 여부 등을 확인한 뒤 `develop`에 병합합니다.

---

## 9. 수정 요청이 발생한 경우

새 브랜치를 만들지 않고 기존 기능 브랜치에서 수정합니다.

```bash
git switch feature/board
git add .
git commit -m "fix: 게시글 검색 오류 수정"
git push
```

기존 Merge Request에 수정 커밋이 자동으로 반영됩니다.

---

## 10. 병합 후 브랜치 정리

기능 브랜치가 `develop`에 병합되면 최신 `develop`을 가져옵니다.

```bash
git switch develop
git pull origin develop
```

로컬 브랜치 삭제:

```bash
git branch -d feature/board
```

원격 브랜치 삭제:

```bash
git push origin --delete feature/board
```

다음 기능은 최신 `develop`에서 새 브랜치를 만들어 시작합니다.

```bash
git switch develop
git pull origin develop
git switch -c feature/board-detail
```

> 하나의 브랜치에서는 하나의 기능 또는 하나의 작업만 수행하는 것을 권장합니다.

---

## 11. 다른 사람이 만든 원격 브랜치 사용

다른 팀원이 GitLab에 `develop_yh` 브랜치를 만들었다면 먼저 원격 브랜치 정보를 가져옵니다.

```bash
git fetch origin
```

원격 브랜치를 확인합니다.

```bash
git branch -a
```

다음 항목이 보이면 원격 브랜치 정보가 정상적으로 반영된 것입니다.

```text
remotes/origin/develop_yh
```

로컬 브랜치로 가져와 이동합니다.

```bash
git switch -c develop_yh --track origin/develop_yh
```

이미 로컬 브랜치가 있다면 다음 명령어만 사용합니다.

```bash
git switch develop_yh
```

주의:

```bash
git switch develop yh
```

위 명령어는 잘못된 명령입니다. 브랜치 이름이 `develop_yh`라면 밑줄까지 정확히 입력해야 합니다.

```bash
git switch develop_yh
```

`git fetch origin`은 매번 반드시 실행할 필요는 없습니다. 다만 다른 사람이 새 원격 브랜치를 만들었는데 내 로컬 Git이 아직 그 브랜치를 모를 때 필요합니다.

---

## 12. 작업 중 develop 최신 내용 반영

기능 개발 중 `develop`에 다른 팀원의 코드가 병합되었다면 다음 순서로 반영합니다.

```bash
git switch develop
git pull origin develop
git switch feature/board
git merge develop
```

충돌이 없다면 작업을 계속합니다.

충돌이 발생하면 파일을 수정한 뒤 다음 명령어를 실행합니다.

```bash
git add .
git commit -m "merge: develop 최신 내용 반영"
git push
```

---

## 13. 병합 충돌 해결

충돌 파일에는 다음 표시가 나타납니다.

```text
<<<<<<< HEAD
현재 브랜치 내용
=======
병합하려는 브랜치 내용
>>>>>>> origin/develop
```

필요한 코드만 남기고 아래 표시를 모두 삭제합니다.

```text
<<<<<<< HEAD
=======
>>>>>>> origin/develop
```

충돌 해결 후:

```bash
git add .
git commit -m "fix: 병합 충돌 해결"
git push
```

병합을 취소하려면:

```bash
git merge --abort
```

---

## 14. 최종 통합 테스트와 master 병합

모든 기능이 `develop`에 합쳐지면 전체 기능을 테스트합니다.

```bash
git switch develop
git pull origin develop
npm install
npm run dev
npm run build
```

테스트가 끝나면 GitLab에서 다음 Merge Request를 생성합니다.

```text
Source branch: develop
Target branch: master
```

최종 흐름:

```text
feature 브랜치
       ↓
    develop
       ↓
     master
       ↓
Netlify 배포
```

---

## 15. 충돌을 줄이는 협업 규칙

다음 파일은 여러 팀원이 자주 수정하므로 충돌이 발생하기 쉽습니다.

```text
src/App.vue
src/router/index.js
src/assets/main.css
package.json
package-lock.json
README.md
```

협업 시 다음 규칙을 권장합니다.

1. 공용 파일을 수정하기 전에 팀원에게 알립니다.
2. 같은 파일을 동시에 수정하지 않도록 역할을 나눕니다.
3. Vue 컴포넌트의 스타일은 가능하면 해당 파일의 `<style scoped>`에 작성합니다.
4. 작업 시작 전에 항상 `develop`의 최신 코드를 가져옵니다.
5. 하나의 브랜치에는 하나의 기능만 포함합니다.
6. Merge Request 검토 후 `develop`에 병합합니다.
7. `master`와 `develop`에서 직접 기능을 개발하지 않습니다.
8. 강제 Push는 사용하지 않습니다.

```bash
git push --force
```

강제 Push는 다른 팀원의 커밋을 삭제할 수 있습니다.

---

## 16. 커밋 메시지 규칙

| 종류 | 설명 | 예시 |
|---|---|---|
| `feat` | 새로운 기능 | `feat: 게시글 작성 기능 구현` |
| `fix` | 오류 수정 | `fix: 게시글 삭제 오류 수정` |
| `design` | UI 및 CSS | `design: 모바일 화면 적용` |
| `docs` | 문서 수정 | `docs: Git 협업 가이드 작성` |
| `refactor` | 코드 구조 개선 | `refactor: 게시판 로직 분리` |
| `chore` | 설정 및 배포 | `chore: Netlify 설정 추가` |
| `merge` | 브랜치 내용 병합 | `merge: develop 최신 내용 반영` |

형식:

```text
종류: 작업 내용
```

---

## 17. 명령어 빠른 정리

### 프로젝트 최초 실행

```bash
git clone https://lab.ssafy.com/kyh981014/team-pjt.git
cd team-pjt
npm install
cp .env.example .env
npm run dev
```

### 기능 작업 시작

```bash
git switch develop
git pull origin develop
git switch -c feature/기능명
```

### 작업 저장

```bash
git status
git add .
git commit -m "feat: 작업 내용"
git push -u origin feature/기능명
```

### 병합 완료 후

```bash
git switch develop
git pull origin develop
git branch -d feature/기능명
```

### 다른 사람이 만든 원격 브랜치 가져오기

```bash
git fetch origin
git switch -c 브랜치명 --track origin/브랜치명
```

---

## 18. 문서 커밋 방법

이 문서를 프로젝트의 `docs` 폴더에 저장한 뒤 다음 명령어를 실행합니다.

```bash
git switch develop
git pull origin develop
git switch -c docs/setup-and-git-guide
```

파일 위치 예시:

```text
docs/LocalHub_초기환경설정_및_Git_브랜치_가이드.md
```

커밋 및 Push:

```bash
git add docs/LocalHub_초기환경설정_및_Git_브랜치_가이드.md
git commit -m "docs: 초기 환경설정 및 Git 브랜치 가이드 작성"
git push -u origin docs/setup-and-git-guide
```

GitLab에서 Merge Request를 생성합니다.

```text
Source branch: docs/setup-and-git-guide
Target branch: develop
```
