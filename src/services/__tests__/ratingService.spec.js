import {
    beforeEach,
    describe,
    expect,
    it,
} from 'vitest'

import {
    addPlaceRating,
    calculateRatingSummary,
    getPlaceRatingSummary,
    getPlaceRatings,
} from '../ratingService'

import {
    RATING_STORAGE_KEY,
} from '../../constants/ratings'

describe('ratingService', () => {
    beforeEach(() => {
        window.localStorage.removeItem(
            RATING_STORAGE_KEY,
        )
    })

    it('1점부터 5점까지 저장한다', () => {
        for (
            let rating = 1;
            rating <= 5;
            rating += 1
        ) {
            addPlaceRating({
                poiId: 'place-a',
                rating,
            })
        }

        const ratings =
            getPlaceRatings('place-a')

        expect(ratings).toHaveLength(5)

        expect(
            ratings.map(
                (ratingRecord) =>
                    ratingRecord.rating,
            ),
        ).toEqual(
            expect.arrayContaining([
                1,
                2,
                3,
                4,
                5,
            ]),
        )
    })

    it('0점과 6점을 거부한다', () => {
        expect(() => {
            addPlaceRating({
                poiId: 'place-a',
                rating: 0,
            })
        }).toThrow(
            '별점은 1점부터 5점까지 선택해야 합니다.',
        )

        expect(() => {
            addPlaceRating({
                poiId: 'place-a',
                rating: 6,
            })
        }).toThrow(
            '별점은 1점부터 5점까지 선택해야 합니다.',
        )
    })

    it('별점이 없으면 평균은 null이고 개수는 0이다', () => {
        expect(
            getPlaceRatingSummary(
                'empty-place',
            ),
        ).toEqual({
            average: null,
            count: 0,
        })
    })

    it('3점, 4점, 5점의 평균은 4.0이다', () => {
        const summary =
            calculateRatingSummary([
                {
                    rating: 3,
                },
                {
                    rating: 4,
                },
                {
                    rating: 5,
                },
            ])

        expect(summary).toEqual({
            average: 4,
            count: 3,
        })
    })

    it('장소별 별점을 분리한다', () => {
        addPlaceRating({
            poiId: 'place-a',
            rating: 5,
        })

        addPlaceRating({
            poiId: 'place-a',
            rating: 3,
        })

        addPlaceRating({
            poiId: 'place-b',
            rating: 1,
        })

        expect(
            getPlaceRatingSummary('place-a'),
        ).toEqual({
            average: 4,
            count: 2,
        })

        expect(
            getPlaceRatingSummary('place-b'),
        ).toEqual({
            average: 1,
            count: 1,
        })
    })
})