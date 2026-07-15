import { createRouter, createWebHistory } from 'vue-router'

const routes = [
    {
        path: '/',
        name: 'home',
        component: () => import('../pages/HomePage.vue'),
    },
    {
        path: '/recommend',
        name: 'recommend',
        component: () =>
            import('../pages/RecommendPage.vue'),
    },
    {
        path: '/places',
        name: 'places',
        component: () =>
            import('../pages/PlacesPage.vue'),
    },
    {
        path: '/places/:id',
        name: 'place-detail',
        component: () =>
            import('../pages/PlaceDetailPage.vue'),
    },
    {
        path: '/board',
        name: 'board',
        component: () =>
            import('../pages/BoardPage.vue'),
    },
    {
        path: '/board/write',
        name: 'board-write',
        component: () =>
            import('../pages/BoardWritePage.vue'),
    },
    {
        path: '/board/:id/edit',
        name: 'board-edit',
        component: () =>
            import('../pages/BoardEditPage.vue'),
    },
    {
        path: '/board/:id',
        name: 'board-detail',
        component: () =>
            import('../pages/BoardDetailPage.vue'),
    },
    {
        path: '/data-sources',
        name: 'data-sources',
        component: () => import('../pages/DataSourcesPage.vue'),
    },
    {
        path: '/about',
        name: 'about',
        component: () => import('../pages/AboutPage.vue'),
    },
    {
  path: '/map',
  name: 'map',

  component: () =>
    import(
      '../pages/MapPage.vue'
    ),

  meta: {
    title:
      '카카오 지도 · 현재 위치',
  },
},
    {
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: () => import('../pages/NotFoundPage.vue'),
    },
]

const router = createRouter({
  history: createWebHistory(),

  routes,

  scrollBehavior(
    to,
    from,
    savedPosition,
  ) {
    /*
     * 브라우저 뒤로 가기·앞으로 가기에서는
     * 사용자가 보던 기존 위치를 복원합니다.
     */
    if (savedPosition) {
      return savedPosition
    }

    /*
     * #board-records, #recommend-results 같은
     * 해시 링크는 고정 헤더 높이를 고려합니다.
     */
    if (to.hash) {
      return {
        el: to.hash,
        top: 138,
        behavior: 'smooth',
      }
    }

    /*
     * 같은 페이지에서 검색·정렬 query만 변경되면
     * 각 페이지 컴포넌트가 처리하는 위치를 유지합니다.
     */
    if (
      to.path === from.path
    ) {
      return false
    }

    /*
     * 새로운 페이지로 이동할 때는 상단으로 이동합니다.
     */
    return {
      left: 0,
      top: 0,
    }
  },
})

export default router