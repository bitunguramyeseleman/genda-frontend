import { useEffect, useState } from 'react'

// 3D reveal on scroll and 3D tilt on hover for sections and cards.
// Usage: const ref = use3DEffects(); <main ref={ref}>
export default function use3DEffects() {
  const [root, setRoot] = useState(null)

  useEffect(() => {
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const seen = new WeakSet()
    const timers = []

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return
          observer.unobserve(target)
          target.classList.add('fx-show')
          target.classList.remove('fx-hidden')
          timers.push(setTimeout(() => target.classList.remove('fx-show'), 800))
        })
      },
      { rootMargin: '0px 0px -8% 0px' }
    )

    // Pages load lazily and fetch data, so keep watching for new content
    const scan = () => {
      root.querySelectorAll('section, article').forEach((element) => {
        if (seen.has(element)) return
        seen.add(element)
        element.classList.add('fx-hidden')
        observer.observe(element)
      })
    }
    scan()
    const mutations = new MutationObserver(scan)
    mutations.observe(root, { childList: true, subtree: true })

    let tilted = null
    const reset = () => {
      if (tilted) tilted.style.transform = ''
      tilted = null
    }
    const tilt = (event) => {
      if (event.pointerType !== 'mouse') return
      const card = event.target.closest('article')
      if (card !== tilted) reset()
      // Leave forms and maps flat so they stay easy to use
      if (!card || card.querySelector('input, select, textarea, .leaflet-container')) return

      const box = card.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width - 0.5
      const y = (event.clientY - box.top) / box.height - 0.5
      card.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-4px)`
      tilted = card
    }
    root.addEventListener('pointermove', tilt)
    root.addEventListener('pointerleave', reset)

    return () => {
      observer.disconnect()
      mutations.disconnect()
      timers.forEach(clearTimeout)
      reset()
      root.removeEventListener('pointermove', tilt)
      root.removeEventListener('pointerleave', reset)
      root.querySelectorAll('.fx-hidden').forEach((element) => element.classList.remove('fx-hidden'))
    }
  }, [root])

  return setRoot
}
