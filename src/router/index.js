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
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: () => import('../pages/NotFoundPage.vue'),
    },
]

const router = createRouter({
    history: createWebHistory(),
    routes,

    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) {
            return savedPosition
        }

        return {
            top: 0,
            behavior: 'smooth',
        }
    },
})

export default router