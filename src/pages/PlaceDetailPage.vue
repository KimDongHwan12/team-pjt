<script setup>
import {
  computed,
  ref,
  watch,
} from 'vue'

import { useRoute } from 'vue-router'

import DefaultLayout from '../layouts/DefaultLayout.vue'
import PlaceImage from '../components/place/PlaceImage.vue'
import PlaceCard from '../components/place/PlaceCard.vue'
import PlaceRatingPanel from '../components/rating/PlaceRatingPanel.vue'

import {
  findPlaceById,
  loadPlaceCategory,
} from '../services/seoulDataService'

import {
  formatTourApiDate,
} from '../utils/placeNormalizer'

const route = useRoute()

const place = ref(null)
const relatedPlaces = ref([])
const isLoading = ref(false)
const errorMessage = ref('')

let latestRequestId = 0

const mapUrl = computed(() => {
  if (
    !place.value ||
    !place.value.hasCoordinate
  ) {
    return ''
  }

  const query = encodeURIComponent(
    `${place.value.latitude},${place.value.longitude}`,
  )

  return `https://www.google.com/maps/search/?api=1&query=${query}`
})

const telephoneUrl = computed(() => {
  if (!place.value?.telephone) {
    return ''
  }

  const number = place.value.telephone.replace(
    /[^\d+]/g,
    '',
  )

  return number ? `tel:${number}` : ''
})

const modifiedDate = computed(() => {
  return formatTourApiDate(
    place.value?.modifiedAt,
  )
})

const loadPlaceDetail = async () => {
  const requestId = ++latestRequestId

  isLoading.value = true
  errorMessage.value = ''
  place.value = null
  relatedPlaces.value = []

  try {
    const result = await findPlaceById(
      route.params.id,
      String(route.query.category ?? ''),
    )

    if (requestId !== latestRequestId) {
      return
    }

    if (!result.place) {
      errorMessage.value =
        '해당 장소를 찾을 수 없습니다.'

      return
    }

    place.value = result.place

    try {
      const category = await loadPlaceCategory(
        result.place.typeKey,
      )

      if (requestId !== latestRequestId) {
        return
      }

      relatedPlaces.value = category.items
        .filter(
          (item) => item.id !== result.place.id,
        )
        .slice(0, 3)
    } catch {
      relatedPlaces.value = []
    }
  } catch (error) {
    if (requestId !== latestRequestId) {
      return
    }

    errorMessage.value =
      error instanceof Error
        ? error.message
        : '장소 정보를 불러오지 못했습니다.'
  } finally {
    if (requestId === latestRequestId) {
      isLoading.value = false
    }
  }
}

watch(
  [
    () => route.params.id,
    () => route.query.category,
  ],
  loadPlaceDetail,
  {
    immediate: true,
  },
)
</script>

<template>
  <DefaultLayout>
    <section class="place-detail-page">
      <div class="page-container">
        <nav
          class="place-breadcrumb"
          aria-label="현재 위치"
        >
          <RouterLink to="/">홈</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink to="/places">
            장소 탐색
          </RouterLink>

          <template v-if="place">
            <span aria-hidden="true">/</span>
            <span>{{ place.title }}</span>
          </template>
        </nav>

        <div
          v-if="isLoading"
          class="place-detail-loading"
          aria-live="polite"
        >
          장소 정보를 불러오는 중입니다.
        </div>

        <div
          v-else-if="errorMessage"
          class="place-empty-state"
        >
          <h1>장소를 찾을 수 없습니다.</h1>
          <p>{{ errorMessage }}</p>

          <RouterLink
            to="/places"
            class="button button--primary"
          >
            장소 목록으로
          </RouterLink>
        </div>

        <template v-else-if="place">
          <article class="place-detail">
            <div class="place-detail__image">
              <PlaceImage
                :src="
                  place.originalImageUrl ||
                  place.imageUrl
                "
                :alt="`${place.title} 대표 이미지`"
                loading="eager"
              />
            </div>

            <div class="place-detail__content">
              <p class="eyebrow">
                {{ place.typeLabel }}
              </p>

              <h1>{{ place.title }}</h1>

              <p class="place-detail__address">
                {{
                  place.address ||
                  '주소 정보가 제공되지 않았습니다.'
                }}
              </p>

              <div class="place-detail__actions">
                <a
                  v-if="mapUrl"
                  :href="mapUrl"
                  class="button button--primary"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  지도에서 보기
                </a>

                <a
                  v-if="telephoneUrl"
                  :href="telephoneUrl"
                  class="button button--secondary"
                >
                  전화하기
                </a>

                <RouterLink
                  :to="{
                    name: 'places',
                    query: {
                      category: place.typeKey,
                    },
                  }"
                  class="button button--secondary"
                >
                  같은 분류 보기
                </RouterLink>
              </div>
            </div>
          </article>

          <section class="place-information">
            <h2>기본 정보</h2>

            <dl>
              <div>
                <dt>분류</dt>
                <dd>{{ place.typeLabel }}</dd>
              </div>

              <div>
                <dt>주소</dt>
                <dd>
                  {{
                    place.address ||
                    '정보 없음'
                  }}
                </dd>
              </div>

              <div>
                <dt>우편번호</dt>
                <dd>
                  {{
                    place.zipcode ||
                    '정보 없음'
                  }}
                </dd>
              </div>

              <div>
                <dt>전화번호</dt>
                <dd>
                  {{
                    place.telephone ||
                    '정보 없음'
                  }}
                </dd>
              </div>

              <div>
                <dt>좌표</dt>
                <dd v-if="place.hasCoordinate">
                  위도 {{ place.latitude }},
                  경도 {{ place.longitude }}

                  <span
                    v-if="
                      !place.isCoordinateInSeoul
                    "
                    class="coordinate-warning"
                  >
                    좌표 확인 필요
                  </span>
                </dd>

                <dd v-else>
                  정보 없음
                </dd>
              </div>

              <div>
                <dt>최종 수정</dt>
                <dd>
                  {{
                    modifiedDate ||
                    '정보 없음'
                  }}
                </dd>
              </div>

              <div>
                <dt>콘텐츠 ID</dt>
                <dd>{{ place.id }}</dd>
              </div>

              <div>
                <dt>원본 파일</dt>
                <dd>
                  {{ place.sourceFileName }}
                </dd>
              </div>
            </dl>
          </section>

<PlaceRatingPanel
  :poi-id="place.id"
  :place-title="place.title"
/>

          <aside class="place-data-notice">
            <strong>데이터 안내</strong>

            <p>
              이 화면은
              <code>
                public/data/seoul/{{
                  place.sourceFileName
                }}
              </code>
              원본 데이터를 읽어 표시합니다.
              운영시간, 요금, 현재 영업 여부는
              원본 파일에 포함되지 않을 수 있습니다.
            </p>
          </aside>

          <section
            v-if="relatedPlaces.length"
            class="related-place-section"
          >
            <div class="section-heading">
              <p class="eyebrow">
                MORE PLACES
              </p>

              <h2>
                같은 분류의 다른 장소
              </h2>
            </div>

            <div class="place-grid">
              <PlaceCard
                v-for="relatedPlace in relatedPlaces"
                :key="
                  `${relatedPlace.typeKey}-${relatedPlace.id}`
                "
                :place="relatedPlace"
              />
            </div>
          </section>
        </template>
      </div>
    </section>
  </DefaultLayout>
</template>