<script setup>
import DefaultLayout from '../layouts/DefaultLayout.vue'

const timeOptions = [
  {
    minutes: 30,
    title: '가볍게 환기',
    description: '가까운 장소 한 곳을 빠르게 발견합니다.',
  },
  {
    minutes: 60,
    title: '동네 한 바퀴',
    description: '두세 개의 장소를 연결한 짧은 코스를 탐색합니다.',
  },
  {
    minutes: 90,
    title: '작은 서울 여행',
    description: '여유롭게 즐길 수 있는 지역 코스를 추천받습니다.',
  },
]
</script>

<template>
  <DefaultLayout>
    <section class="hero-section">
      <div class="page-container hero-section__inner">
        <p class="eyebrow">SEOUL LOCAL RECOVERY</p>

        <h1>
          남는 시간이<br />
          서울 여행이 됩니다.
        </h1>

        <p class="hero-section__description">
          30분, 60분, 90분의 여유 시간과 현재 기분에 맞춰
          서울의 관광지, 문화공간, 산책길과 숨은 장소를 발견해 보세요.
        </p>

        <div class="hero-section__actions">
          <RouterLink to="/recommend" class="button button--primary">
            맞춤 코스 추천
          </RouterLink>

          <RouterLink to="/places" class="button button--secondary">
            전체 장소 보기
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="time-section">
      <div class="page-container">
        <div class="section-heading">
          <p class="eyebrow">CHOOSE YOUR TIME</p>
          <h2>지금 가능한 시간을 선택하세요</h2>
        </div>

        <div class="time-card-grid">
          <RouterLink
            v-for="option in timeOptions"
            :key="option.minutes"
            :to="{
              path: '/recommend',
              query: { duration: option.minutes },
            }"
            class="time-card"
          >
            <strong>{{ option.minutes }}</strong>
            <span class="time-card__unit">MINUTES</span>
            <h3>{{ option.title }}</h3>
            <p>{{ option.description }}</p>
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="feature-section">
      <div class="page-container feature-grid">
        <article class="feature-card">
          <span class="feature-card__number">01</span>
          <h2>공공데이터 기반</h2>
          <p>
            한국관광공사 TourAPI에서 제공된 서울 지역 데이터를
            브라우저에서 직접 조회합니다.
          </p>
        </article>

        <article class="feature-card">
          <span class="feature-card__number">02</span>
          <h2>취향에 맞는 추천</h2>
          <p>
            사용 가능한 시간과 관심 분야를 조합해
            짧게 즐길 수 있는 서울 코스를 제안합니다.
          </p>
        </article>

        <article class="feature-card">
          <span class="feature-card__number">03</span>
          <h2>지역 경험 공유</h2>
          <p>
            별도의 로그인 없이 지역 정보와 경험을
            브라우저 커뮤니티에 기록합니다.
          </p>
        </article>
      </div>
    </section>
  </DefaultLayout>
</template>