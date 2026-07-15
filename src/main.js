import {
  createApp,
  nextTick,
} from 'vue'

import App from './App.vue'
import router from './router'

import './assets/styles/main.css'
import './assets/styles/design-system.css'
import './assets/styles/dashboard.css'

router.afterEach(async (to, from) => {
  /*
   * 검색·필터처럼 같은 페이지에서 query만 바뀐 경우에는
   * 사용 중인 입력창의 포커스를 강제로 이동하지 않습니다.
   */
  if (to.path === from.path) {
    return
  }

  await nextTick()

  const mainHeading =
    document.querySelector(
      [
        '#app main h1',
        '#app [role="main"] h1',
        '#app h1',
      ].join(','),
    )

  if (
    !(mainHeading instanceof HTMLElement)
  ) {
    return
  }

  mainHeading.setAttribute(
    'tabindex',
    '-1',
  )

  mainHeading.focus({
    preventScroll: true,
  })
})

createApp(App)
  .use(router)
  .mount('#app')