const KAKAO_MAP_SCRIPT_ID =
  'kakao-maps-javascript-sdk'

const DEFAULT_KAKAO_MAP_LIBRARIES =
  Object.freeze([
    'services',
    'clusterer',
  ])

const KAKAO_MAP_LOAD_TIMEOUT_MS =
  30000

const KAKAO_MAP_LOAD_GRACE_MS =
  5000

let kakaoMapLoadPromise = null

const createLoaderError = (
  code,
  message,
  cause,
) => {
  const error = new Error(message)

  error.name = 'KakaoMapLoaderError'
  error.code = code

  if (cause) {
    error.cause = cause
  }

  return error
}

const withTimeout = (
  promise,
  timeoutMs,
) => {
  return new Promise(
    (resolve, reject) => {
      let settled = false
      let timeoutId = null
      let graceTimeoutId = null

      const cleanup = () => {
        if (timeoutId !== null) {
          globalThis.clearTimeout(
            timeoutId,
          )
        }

        if (
          graceTimeoutId !== null
        ) {
          globalThis.clearTimeout(
            graceTimeoutId,
          )
        }
      }

      const resolveOnce = (
        value,
      ) => {
        if (settled) {
          return
        }

        settled = true
        cleanup()
        resolve(value)
      }

      const rejectOnce = (
        error,
      ) => {
        if (settled) {
          return
        }

        settled = true
        cleanup()
        reject(error)
      }

      const resolveIfReady = () => {
        const maps =
          getKakaoMapsNamespace()

        if (
          !maps ||
          typeof maps.Map !==
            'function'
        ) {
          return false
        }

        resolveOnce(maps)

        return true
      }

      timeoutId =
        globalThis.setTimeout(
          () => {
            /*
             * 제한 시간과 SDK 완료가 거의 동시에
             * 발생했을 수 있으므로 먼저 상태를
             * 다시 확인합니다.
             */
            if (resolveIfReady()) {
              return
            }

            /*
             * 바로 오류 처리하지 않고 유예 시간 동안
             * SDK 초기화를 계속 기다립니다.
             */
            graceTimeoutId =
              globalThis.setTimeout(
                () => {
                  if (
                    resolveIfReady()
                  ) {
                    return
                  }

                  rejectOnce(
                    createLoaderError(
                      'SDK_LOAD_TIMEOUT',

                      [
                        '카카오 지도 SDK',
                        '초기화 시간이',
                        '초과되었습니다.',
                        '네트워크 상태와',
                        'JavaScript 키,',
                        '등록 도메인을',
                        '확인해 주세요.',
                      ].join(' '),
                    ),
                  )
                },

                KAKAO_MAP_LOAD_GRACE_MS,
              )

            /*
             * script는 로드됐지만 Map 객체가 아직
             * 준비되지 않은 경우 load 콜백을 한 번 더
             * 등록합니다.
             */
            const maps =
              getKakaoMapsNamespace()

            if (
              typeof maps?.load ===
              'function'
            ) {
              maps.load(() => {
                resolveIfReady()
              })
            }
          },

          timeoutMs,
        )

      promise.then(
        resolveOnce,
        rejectOnce,
      )
    },
  )
}

const getKakaoMapsNamespace = () => {
  if (typeof window === 'undefined') {
    return null
  }

  return window.kakao?.maps ?? null
}

const normalizeLibraries = (
  libraries,
) => {
  const source = Array.isArray(libraries)
    ? libraries
    : DEFAULT_KAKAO_MAP_LIBRARIES

  return [
    ...new Set(
      source
        .map((library) => {
          return String(
            library ?? '',
          ).trim()
        })
        .filter(Boolean),
    ),
  ]
}

const completeSdkLoading = (
  resolve,
  reject,
) => {
  const maps =
    getKakaoMapsNamespace()

  if (!maps) {
    reject(
      createLoaderError(
        'SDK_NAMESPACE_MISSING',
        '카카오 지도 SDK 네임스페이스를 찾을 수 없습니다.',
      ),
    )

    return
  }

  /*
   * 이미 모든 지도 객체가 준비된 경우입니다.
   */
  if (
    typeof maps.Map === 'function'
  ) {
    resolve(maps)
    return
  }

  /*
   * autoload=false로 불러온 SDK는
   * maps.load 콜백 이후 사용해야 합니다.
   */
  if (
    typeof maps.load !== 'function'
  ) {
    reject(
      createLoaderError(
        'SDK_LOAD_FUNCTION_MISSING',
        '카카오 지도 SDK 초기화 함수를 찾을 수 없습니다.',
      ),
    )

    return
  }

  maps.load(() => {
    const loadedMaps =
      getKakaoMapsNamespace()

    if (
      !loadedMaps ||
      typeof loadedMaps.Map !==
        'function'
    ) {
      reject(
        createLoaderError(
          'SDK_INITIALIZATION_FAILED',
          '카카오 지도 SDK 초기화에 실패했습니다.',
        ),
      )

      return
    }

    resolve(loadedMaps)
  })
}

const createSdkLoadPromise = ({
  appKey,
  libraries,
}) => {
  return new Promise(
    (resolve, reject) => {
      if (
        typeof window ===
          'undefined' ||
        typeof document ===
          'undefined'
      ) {
        reject(
          createLoaderError(
            'BROWSER_REQUIRED',
            '카카오 지도는 브라우저 환경에서만 사용할 수 있습니다.',
          ),
        )

        return
      }

      const existingMaps =
        getKakaoMapsNamespace()

      if (existingMaps) {
        completeSdkLoading(
          resolve,
          reject,
        )

        return
      }

      const existingScript =
  document.getElementById(
    KAKAO_MAP_SCRIPT_ID,
  )

if (existingScript) {
  const scriptState =
    existingScript.dataset.loadState

  /*
   * HMR 또는 재진입 과정에서 script의 load 이벤트가
   * 이미 끝난 경우 load 이벤트를 다시 기다리지 않습니다.
   */
  if (scriptState === 'loaded') {
    completeSdkLoading(
      resolve,
      reject,
    )

    return
  }

  /*
   * 이전 로드가 실패한 script라면 제거하고
   * 아래에서 새 script를 생성합니다.
   */
  if (scriptState === 'failed') {
    existingScript.remove()
  } else {
    const handleLoad = () => {
      removeListeners()

      existingScript.dataset.loadState =
        'loaded'

      completeSdkLoading(
        resolve,
        reject,
      )
    }

    const handleError = () => {
      removeListeners()

      existingScript.dataset.loadState =
        'failed'

      existingScript.remove()

      reject(
        createLoaderError(
          'SDK_SCRIPT_FAILED',

          [
            '카카오 지도 SDK 스크립트를',
            '불러오지 못했습니다.',
            '키와 등록 도메인을 확인해 주세요.',
          ].join(' '),
        ),
      )
    }

    const removeListeners = () => {
      existingScript.removeEventListener(
        'load',
        handleLoad,
      )

      existingScript.removeEventListener(
        'error',
        handleError,
      )
    }

    existingScript.addEventListener(
      'load',
      handleLoad,
      {
        once: true,
      },
    )

    existingScript.addEventListener(
      'error',
      handleError,
      {
        once: true,
      },
    )

    return
  }
}
      const sdkUrl = new URL(
        'https://dapi.kakao.com/v2/maps/sdk.js',
      )

      sdkUrl.searchParams.set(
        'appkey',
        appKey,
      )

      sdkUrl.searchParams.set(
        'autoload',
        'false',
      )

      if (libraries.length) {
        sdkUrl.searchParams.set(
          'libraries',
          libraries.join(','),
        )
      }

      const script =
        document.createElement(
          'script',
        )

      script.id =
        KAKAO_MAP_SCRIPT_ID

      script.src =
        sdkUrl.toString()

      script.async = true
      script.defer = true

      script.dataset.loadState =
        'loading'

      script.addEventListener(
        'load',
        () => {
          script.dataset.loadState =
            'loaded'

          completeSdkLoading(
            resolve,
            reject,
          )
        },
        {
          once: true,
        },
      )

      script.addEventListener(
        'error',
        (event) => {
          script.dataset.loadState =
            'failed'

          script.remove()

          reject(
            createLoaderError(
              'SDK_SCRIPT_FAILED',
              '카카오 지도 SDK를 불러오지 못했습니다. JavaScript 키와 등록 도메인을 확인해 주세요.',
              event,
            ),
          )
        },
        {
          once: true,
        },
      )

      document.head.appendChild(
        script,
      )
    },
  )
}

export const isKakaoMapReady = () => {
  const maps =
    getKakaoMapsNamespace()

  return Boolean(
    maps &&
    typeof maps.Map === 'function',
  )
}

export const getKakaoMapKeyStatus =
  () => {
    const appKey = String(
      import.meta.env
        .VITE_KAKAO_MAP_JAVASCRIPT_KEY ??
        '',
    ).trim()

    return {
      configured:
        Boolean(appKey),

      message: appKey
        ? '카카오 지도 JavaScript 키가 설정되어 있습니다.'
        : 'VITE_KAKAO_MAP_JAVASCRIPT_KEY가 설정되지 않았습니다.',
    }
  }

export const loadKakaoMaps = ({
  libraries =
    DEFAULT_KAKAO_MAP_LIBRARIES,
} = {}) => {
  if (isKakaoMapReady()) {
    return Promise.resolve(
      getKakaoMapsNamespace(),
    )
  }

  if (kakaoMapLoadPromise) {
    return kakaoMapLoadPromise
  }

  const appKey = String(
    import.meta.env
      .VITE_KAKAO_MAP_JAVASCRIPT_KEY ??
      '',
  ).trim()

  if (!appKey) {
    return Promise.reject(
      createLoaderError(
        'APP_KEY_MISSING',
        '카카오 지도 JavaScript 키가 없습니다. .env.local의 VITE_KAKAO_MAP_JAVASCRIPT_KEY를 확인해 주세요.',
      ),
    )
  }

  const normalizedLibraries =
    normalizeLibraries(
      libraries,
    )

 kakaoMapLoadPromise =
  withTimeout(
    createSdkLoadPromise({
      appKey,

      libraries:
        normalizedLibraries,
    }),

    KAKAO_MAP_LOAD_TIMEOUT_MS,
  ).catch((error) => {
    kakaoMapLoadPromise = null

    throw error
  })
  return kakaoMapLoadPromise
}

export {
  DEFAULT_KAKAO_MAP_LIBRARIES,
  KAKAO_MAP_SCRIPT_ID,
}