<script setup>
import {
  computed,
  onMounted,
  ref,
} from 'vue'

import DefaultLayout from '../layouts/DefaultLayout.vue'

import DashboardCard from '../components/common/DashboardCard.vue'
import SectionHeader from '../components/common/SectionHeader.vue'

import HomeDataSummary from '../components/home/HomeDataSummary.vue'
import HomeExplorePanel from '../components/home/HomeExplorePanel.vue'
import HomeRecommendationPanel from '../components/home/HomeRecommendationPanel.vue'
import HomePopularPlaces from '../components/home/HomePopularPlaces.vue'
import HomeRecentBoard from '../components/home/HomeRecentBoard.vue'

import {
  SEOUL_DATA_FILES,
} from '../constants/dataFiles'

import {
  getBoardPosts,
} from '../services/boardService'

import {
  loadAllPlaceCategories,
} from '../services/seoulDataService'

const places = ref([])
const boardPosts = ref([])
const dataErrors = ref([])

const isLoading = ref(true)

const totalDataCount = computed(() => {
  return SEOUL_DATA_FILES.reduce(
    (total, source) => {
      return (
        total +
        Number(source.total ?? 0)
      )
    },
    0,
  )
})

const coordinatePlaceCount = computed(() => {
  return places.value.filter((place) => {
    return (
      place.hasCoordinate &&
      place.isCoordinateInSeoul
    )
  }).length
})

const summaryItems = computed(() => {
  return [
    {
      label: '연결된 서울 데이터',
      value:
        `${totalDataCount.value.toLocaleString(
          'ko-KR',
        )}건`,
      description:
        '한국관광공사 TourAPI',
      icon: '▦',
      iconClass:
        'home-summary-card__icon--blue',
    },
    {
      label: '장소 분류',
      value:
        `${SEOUL_DATA_FILES.length}개`,
      description:
        '관광·문화·축제·코스 등',
      icon: '◎',
      iconClass:
        'home-summary-card__icon--teal',
    },
    {
      label: '서울 좌표 데이터',
      value:
        `${coordinatePlaceCount.value.toLocaleString(
          'ko-KR',
        )}건`,
      description:
        '추천과 거리 계산에 사용',
      icon: '⌖',
      iconClass:
        'home-summary-card__icon--green',
    },
    {
      label: '내 커뮤니티 글',
      value:
        `${boardPosts.value.length.toLocaleString(
          'ko-KR',
        )}개`,
      description:
        '현재 브라우저에 저장',
      icon: '✎',
      iconClass:
        'home-summary-card__icon--amber',
    },
  ]
})

const calculatePlaceQuality = (place) => {
  return [
    place.imageUrl,
    place.address,
    place.telephone,
    place.hasCoordinate,
  ].filter(Boolean).length
}

const featuredPlaces = computed(() => {
  const sortedPlaces = [
    ...places.value,
  ].sort((firstPlace, secondPlace) => {
    return (
      calculatePlaceQuality(
        secondPlace,
      ) -
        calculatePlaceQuality(
          firstPlace,
        ) ||
      firstPlace.title.localeCompare(
        secondPlace.title,
        'ko',
      )
    )
  })

  const selectedPlaces = []

  SEOUL_DATA_FILES.forEach((source) => {
    const candidate =
      sortedPlaces.find((place) => {
        return (
          place.typeKey === source.key &&
          !selectedPlaces.some(
            (selectedPlace) =>
              selectedPlace.id ===
                place.id &&
              selectedPlace.typeKey ===
                place.typeKey,
          )
        )
      })

    if (candidate) {
      selectedPlaces.push(candidate)
    }
  })

  return selectedPlaces.slice(0, 5)
})

const mapPlaces = computed(() => {
  const coordinatePlaces =
    places.value.filter((place) => {
      return (
        place.hasCoordinate &&
        place.isCoordinateInSeoul
      )
    })

  const selectedPlaces = []

  SEOUL_DATA_FILES.forEach((source) => {
    coordinatePlaces
      .filter((place) => {
        return (
          place.typeKey === source.key
        )
      })
      .slice(0, 3)
      .forEach((place) => {
        selectedPlaces.push(place)
      })
  })

  return selectedPlaces.slice(0, 18)
})

const recommendationPlaces = computed(() => {
  return featuredPlaces.value.slice(0, 3)
})

const recentBoardPosts = computed(() => {
  return boardPosts.value.slice(0, 4)
})

const serviceLinks = [
  {
    icon: '30',
    title: '상황별 틈새 추천',
    description:
      '30분, 60분, 90분에 맞는 서울 코스를 찾아보세요.',
    to: '/recommend',
    className:
      'service-link-card--blue',
  },
  {
    icon: '⌖',
    title: '서울 장소 탐색',
    description:
      '카테고리와 검색을 이용해 서울 장소를 살펴보세요.',
    to: '/places',
    className:
      'service-link-card--teal',
  },
  {
    icon: '✎',
    title: '커뮤니티 공유',
    description:
      '서울에서 발견한 경험과 정보를 익명으로 공유하세요.',
    to: '/board',
    className:
      'service-link-card--green',
  },
  {
    icon: 'i',
    title: '공공데이터 정보',
    description:
      '사용 중인 데이터 출처와 라이선스를 확인하세요.',
    to: '/data-sources',
    className:
      'service-link-card--amber',
  },
]

const loadHomeData = async () => {
  isLoading.value = true

  boardPosts.value =
    getBoardPosts()

  try {
    const result =
      await loadAllPlaceCategories()

    places.value = result.places
    dataErrors.value = result.errors
  } catch (error) {
    console.error(
      '홈 화면 데이터를 불러오지 못했습니다.',
      error,
    )

    places.value = []

    dataErrors.value = [
      error,
    ]
  } finally {
    isLoading.value = false
  }
}

onMounted(loadHomeData)
</script>

<template>
  <DefaultLayout>
    <section class="home-dashboard">
      <div class="page-container">
        <header class="home-dashboard-hero">
          <div class="home-dashboard-hero__copy">
            <p class="home-dashboard-hero__eyebrow">
              TIME FIT SEOUL GUIDE
            </p>

            <h1>
              지금의 상황에 딱 맞는
              <strong>서울 틈새 여행</strong>
            </h1>

            <p>
              갑자기 생긴 30분, 60분, 90분의
              여유를 서울의 새로운 장소와
              경험으로 채워보세요.
            </p>

            <div class="home-dashboard-hero__actions">
              <RouterLink
                to="/recommend"
                class="dashboard-primary-link"
              >
                코스 추천받기

                <span aria-hidden="true">
                  →
                </span>
              </RouterLink>

              <RouterLink
                to="/places"
                class="dashboard-secondary-link"
              >
                장소 둘러보기
              </RouterLink>
            </div>
          </div>

          <div
            class="home-dashboard-hero__visual"
            aria-hidden="true"
          >
            <div class="hero-time-card hero-time-card--30">
              <span>30</span>
              <small>가벼운 한 곳</small>
            </div>

            <div class="hero-time-card hero-time-card--60">
              <span>60</span>
              <small>여유로운 두 곳</small>
            </div>

            <div class="hero-time-card hero-time-card--90">
              <span>90</span>
              <small>짧은 서울 코스</small>
            </div>

            <div class="hero-location-pin">
              <span>●</span>
            </div>
          </div>
        </header>

        <section class="home-service-links">
          <RouterLink
            v-for="item in serviceLinks"
            :key="item.title"
            :to="item.to"
            class="service-link-card"
            :class="item.className"
          >
            <div class="service-link-card__icon">
              {{ item.icon }}
            </div>

            <div>
              <strong>{{ item.title }}</strong>

              <p>{{ item.description }}</p>
            </div>

            <span aria-hidden="true">
              →
            </span>
          </RouterLink>
        </section>

        <HomeDataSummary
          :items="summaryItems"
          :is-loading="isLoading"
        />

        <div
          v-if="dataErrors.length"
          class="home-dashboard-warning"
          role="status"
        >
          일부 서울 데이터 파일을 불러오지
          못했습니다. 정상적으로 읽은 데이터만
          화면에 표시합니다.
        </div>

        <section class="home-dashboard-main-grid">
          <HomeExplorePanel
            :places="mapPlaces"
            :is-loading="isLoading"
          />

          <HomeRecommendationPanel
            :places="recommendationPlaces"
            :is-loading="isLoading"
          />
        </section>

        <HomePopularPlaces
          :places="featuredPlaces"
          :is-loading="isLoading"
        />

        <section class="home-dashboard-bottom-grid">
          <HomeRecentBoard
            :posts="recentBoardPosts"
          />

          <DashboardCard
            class="home-guide-panel"
            elevated
          >
            <SectionHeader
              eyebrow="SERVICE GUIDE"
              title="30·60·90 이용 안내"
              description="데이터에 존재하는 정보만 사용하고, 없는 운영 정보는 추정하지 않습니다."
              link-to="/about"
              link-label="서비스 소개"
            />

            <div class="home-guide-list">
              <article>
                <span>01</span>

                <div>
                  <strong>
                    여유 시간 선택
                  </strong>

                  <p>
                    30분, 60분, 90분 중
                    지금 사용할 수 있는 시간을
                    선택합니다.
                  </p>
                </div>
              </article>

              <article>
                <span>02</span>

                <div>
                  <strong>
                    관심 분야 설정
                  </strong>

                  <p>
                    관광지, 문화시설, 축제,
                    쇼핑 등 원하는 분야를
                    선택합니다.
                  </p>
                </div>
              </article>

              <article>
                <span>03</span>

                <div>
                  <strong>
                    장소 상세 확인
                  </strong>

                  <p>
                    주소와 전화번호, 좌표,
                    브라우저 별점 정보를
                    확인합니다.
                  </p>
                </div>
              </article>
            </div>
          </DashboardCard>
        </section>
      </div>
    </section>
  </DefaultLayout>
</template>