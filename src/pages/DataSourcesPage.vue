<script setup>
import DefaultLayout from '../layouts/DefaultLayout.vue'
import { SEOUL_DATA_FILES } from '../constants/dataFiles'
</script>

<template>
  <DefaultLayout>
    <section class="page-section">
      <div class="page-container">
        <div class="section-heading">
          <p class="eyebrow">OPEN DATA</p>
          <h1>데이터 출처</h1>

          <p>
            30·60·90은 한국관광공사 TourAPI 4.0에서 수집된
            서울 지역 JSON 데이터를 사용합니다.
          </p>
        </div>

        <section class="source-summary">
          <dl>
            <div>
              <dt>제공 기관</dt>
              <dd>한국관광공사</dd>
            </div>

            <div>
              <dt>데이터명</dt>
              <dd>국문 관광정보 서비스 TourAPI 4.0</dd>
            </div>

            <div>
              <dt>대상 지역</dt>
              <dd>서울특별시</dd>
            </div>

            <div>
              <dt>라이선스</dt>
              <dd>공공누리 제3유형 — 출처 표시, 변경 금지</dd>
            </div>
          </dl>
        </section>

        <section class="data-file-section">
          <h2>현재 등록된 서울 데이터</h2>

          <p class="data-path-notice">
            모든 JSON 원본 데이터는
            <code>public/data/seoul</code>
            폴더에 있습니다.
          </p>

          <article
  v-for="dataFile in SEOUL_DATA_FILES"
  :key="dataFile.key"
  class="data-file-card"
>
  <span>
    CONTENT TYPE {{ dataFile.contentTypeId }}
  </span>

  <h3>{{ dataFile.label }}</h3>

  <p>
    {{ dataFile.total.toLocaleString('ko-KR') }}건
  </p>

  <code>{{ dataFile.fileName }}</code>
</article>
        </section>

        <p class="license-notice">
          원본 JSON 파일의 데이터 내용은 수정하지 않으며,
          서비스 화면에서 필요한 표시 형식으로만 변환해 사용합니다.
        </p>
      </div>
    </section>
  </DefaultLayout>
</template>