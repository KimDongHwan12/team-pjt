<script setup>
import DefaultLayout from '../layouts/DefaultLayout.vue'
</script>

<template>
  <DefaultLayout>
    <section class="page-section">
      <div class="page-container">
        <div class="about-panel">
          <p class="eyebrow">ABOUT 30·60·90</p>

          <h1>짧은 여유를 지역 경험으로</h1>

          <p>
            30·60·90은 서울에서 생긴 짧은 여유 시간을
            새로운 지역 경험으로 바꾸는 공공데이터 기반 서비스입니다.
          </p>

          <p>
            사용자는 관광지, 문화시설, 여행코스, 행사,
            레포츠, 쇼핑과 숙박 정보를 확인하고,
            자신이 경험한 지역 정보를 익명 커뮤니티에 기록할 수 있습니다.
          </p>

          <RouterLink to="/recommend" class="button button--primary">
            코스 추천 시작
          </RouterLink>
        </div>
      </div>
    </section>
  </DefaultLayout>
</template>