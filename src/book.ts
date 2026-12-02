export const PAGE_COUNT = 20
const BOOK_VERSION = '2026-12-02-2'

export const pages = [
  ...Array.from({ length: 18 }, (_, index) => ({
    number: index + 1,
    image: `/book/page-${String(index + 1).padStart(2, '0')}.webp?v=${BOOK_VERSION}`,
  })),
  { number: 19, image: '/book/page-blank.svg' },
  { number: 20, image: `/book/page-19.webp?v=${BOOK_VERSION}` },
]
