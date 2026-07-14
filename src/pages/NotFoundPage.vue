<script setup>
import DefaultLayout from '../layouts/DefaultLayout.vue'
</script>

<template>
  <DefaultLayout>
    <section class="page-section">
      <div class="page-container">
        <div class="not-found-panel">
          <p class="not-found-panel__code">404</p>

          <h1>페이지를 찾을 수 없습니다.</h1>

          <p>
            주소가 변경되었거나 존재하지 않는 페이지입니다.
          </p>

          <RouterLink to="/" class="button button--primary">
            홈으로 이동
          </RouterLink>
        </div>
      </div>
    </section>
  </DefaultLayout>
</template>