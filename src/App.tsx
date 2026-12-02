import { PointerEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PAGE_COUNT, pages } from './book'

type Spread = { left: number; right: number }
type DragStart = { id: number; x: number; y: number; slot: 'left' | 'right' }
const arabicNumber = (value: number) => new Intl.NumberFormat('ar-OM', { useGrouping: false }).format(value)

export default function App() {
  const [position, setPosition] = useState(0)
  const [singlePage, setSinglePage] = useState(() => matchMedia('(max-width: 700px), (max-width: 950px) and (max-height: 500px)').matches)
  const [busy, setBusy] = useState(false)
  const [turn, setTurn] = useState<{ source: number; direction: 'next' | 'prev'; cover: boolean } | null>(null)
  const [drag, setDrag] = useState<'left' | 'right' | null>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragStart | null>(null)
  const cacheRef = useRef(new Map<number, HTMLImageElement>())

  const spreadFor = useCallback((pos: number): Spread => {
    if (singlePage) return { left: -1, right: pos }
    if (pos === 0) return { left: -1, right: 0 }
    const evenIndex = pos % 2 === 1 ? pos : pos - 1
    return { left: evenIndex + 1 < PAGE_COUNT ? evenIndex + 1 : -1, right: evenIndex }
  }, [singlePage])
  const spread = useMemo(() => spreadFor(position), [position, spreadFor])

  const fitBook = useCallback(() => {
    const shell = shellRef.current, book = bookRef.current
    if (!shell || !book) return
    const pageRatio = 595.5 / 842.25, pageCount = singlePage ? 1 : 2
    const pageHeight = Math.min(shell.clientHeight, (shell.clientWidth / pageCount) / pageRatio)
    const pageWidth = pageHeight * pageRatio
    book.style.width = `${pageWidth * pageCount}px`
    book.style.height = `${pageHeight}px`
    book.style.left = !singlePage && spread.left < 0 && spread.right >= 0 ? `${-book.offsetWidth / 4}px` : '0px'
  }, [singlePage, spread])

  useLayoutEffect(fitBook, [fitBook])
  useEffect(() => {
    const query = matchMedia('(max-width: 700px), (max-width: 950px) and (max-height: 500px)')
    const update = () => setSinglePage(query.matches)
    query.addEventListener('change', update)
    const observer = new ResizeObserver(fitBook)
    if (shellRef.current) observer.observe(shellRef.current)
    return () => { query.removeEventListener('change', update); observer.disconnect() }
  }, [fitBook])

  useEffect(() => {
    const nearby = new Set([position - 2, position - 1, position, position + 1, position + 2].filter((i) => i >= 0 && i < PAGE_COUNT))
    nearby.forEach((index) => { if (!cacheRef.current.has(index)) { const image = new Image(); image.decoding = 'async'; image.src = pages[index].image; cacheRef.current.set(index, image) } })
    cacheRef.current.forEach((image, index) => { if (!nearby.has(index)) { image.src = ''; cacheRef.current.delete(index) } })
  }, [position])

  const go = useCallback((direction: 1 | -1, animate = true) => {
    if (busy) return
    const step = singlePage ? 1 : 2
    const wrappingForward = direction > 0 && position >= PAGE_COUNT - 1
    const target = direction > 0
      ? (wrappingForward ? 0 : (position === 0 ? 1 : Math.min(PAGE_COUNT - 1, position + step)))
      : (singlePage ? Math.max(0, position - 1) : (position <= 2 ? 0 : Math.max(0, position - step)))
    if (target === position) return
    if (!animate) { setPosition(target); return }
    const oldSpread = spreadFor(position), openingCover = direction > 0 && position === 0
    const source = direction > 0 ? (openingCover || wrappingForward || singlePage ? oldSpread.right : oldSpread.left) : oldSpread.right
    setBusy(true); setTurn({ source, direction: direction > 0 ? 'next' : 'prev', cover: openingCover || wrappingForward }); setPosition(target)
    window.setTimeout(() => { setTurn(null); setBusy(false) }, 710)
  }, [busy, position, singlePage, spreadFor])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((event.target as HTMLElement)?.tagName)) return
      if (event.key === 'ArrowRight' || event.key === 'PageDown') go(1)
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(-1)
    }
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey)
  }, [go])

  const startPointer = (event: PointerEvent<HTMLDivElement>, slot: 'left' | 'right') => {
    if (busy || (event.pointerType === 'mouse' && event.button !== 0)) return
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, slot }; event.currentTarget.setPointerCapture(event.pointerId)
  }
  const movePointer = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current; if (!start || event.pointerId !== start.id) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) setDrag(dx < 0 ? 'left' : 'right')
  }
  const endPointer = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current; if (!start || event.pointerId !== start.id) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    dragRef.current = null; setDrag(null)
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) { go(dx > 0 ? 1 : -1); return }
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return
    if (start.slot === 'left' && !singlePage) { go(1); return }
    if (start.slot !== 'right') return
    if (position === 0 || position >= PAGE_COUNT - 1) { go(1); return }
    if (!singlePage) { go(-1); return }
    const rect = event.currentTarget.getBoundingClientRect(); go(start.x < rect.left + rect.width / 2 ? 1 : -1)
  }

  const pageImage = (index: number, priority = false) => index < 0 ? null : <img src={pages[index].image} alt={`صفحة ${arabicNumber(index + 1)} من كتاب متطوعون بلا حدود`} draggable="false" loading={priority ? 'eager' : undefined} fetchPriority={priority ? 'high' : undefined} />

  return <>
    <header className="topbar"><div className="identity"><p className="occasion">الجمعية العُمانية للأشخاص ذوي الإعاقة - فرع ظفار</p><h1>متطوعون بلا حدود</h1><p className="date">مسيرة عطاء… وأثر مستدام</p></div></header>
    <main className="reader">
      <div className="book-shell" ref={shellRef}>
        <div className={`book${drag ? ` drag-${drag}` : ''}`} ref={bookRef} aria-live="polite" aria-busy={busy || undefined} aria-label={`كتاب متطوعون بلا حدود، الصفحة ${arabicNumber(position + 1)} من ${arabicNumber(PAGE_COUNT)}`} onPointerMove={movePointer} onPointerUp={endPointer} onPointerCancel={() => { dragRef.current = null; setDrag(null) }}>
          <div className={`page-slot left${spread.left < 0 ? ' empty' : ''}`} onPointerDown={(event) => startPointer(event, 'left')}>{pageImage(spread.left)}</div>
          <div className="spine" aria-hidden="true" />
          <div className={`page-slot right${spread.right < 0 ? ' empty' : ''}`} onPointerDown={(event) => startPointer(event, 'right')}>{pageImage(spread.right, true)}</div>
          <div className={`turning-page${turn ? ` ${turn.direction}${turn.cover ? ' cover-turn' : ''}` : ''}`} aria-hidden="true">{turn ? pageImage(turn.source) : null}</div>
        </div>
      </div>
      <div className="controls" aria-label="أدوات تصفح الكتاب"><button className="nav-btn" onClick={() => go(-1)} disabled={position === 0} aria-label="الصفحات السابقة"><span aria-hidden="true">›</span><b>السابق</b></button><button className="nav-btn primary" onClick={() => go(1)} aria-label="الصفحات التالية"><b>التالي</b><span aria-hidden="true">‹</span></button></div>
      <footer className="site-credit" aria-label="تم التصميم بواسطة F.A">
        <span className="made-by">تم التصميم بواسطة</span>
        <img className="signature-image" src="/signature-fa.png" alt="F.A" width="320" height="158" />
      </footer>
    </main>
  </>
}
