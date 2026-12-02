export const PAGE_COUNT = 20

export const pages = [
  ...Array.from({ length: 18 }, (_, index) => ({
    number: index + 1,
    image: `/book/page-${String(index + 1).padStart(2, '0')}.webp`,
    thumb: `/book/thumbs/page-${String(index + 1).padStart(2, '0')}.webp`,
  })),
  { number: 19, image: '/book/page-blank.svg', thumb: '/book/page-blank.svg' },
  { number: 20, image: '/book/page-19.webp', thumb: '/book/thumbs/page-19.webp' },
]

export const sections = [
  { title: 'الغلاف الرئيسي', page: 0 },
  { title: 'كلمة جلالة السلطان هيثم بن طارق', page: 1 },
  { title: 'نص الكلمة السامية', page: 2 },
  { title: 'كلمة معالي وزيرة التنمية الاجتماعية', page: 3 },
  { title: 'كلمة الأستاذة آمال آل إبراهيم', page: 4 },
  { title: 'أهل الهمم', page: 5 },
  { title: 'أصحاب البصمات', page: 9 },
  { title: 'رفاق المسيرة', page: 12 },
  { title: 'الشكر والتقدير', page: 17 },
  { title: 'الغلاف الخلفي', page: 19 },
]
