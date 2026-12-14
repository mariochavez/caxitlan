import { Controller } from "@hotwired/stimulus"

// Opens the photographs large, one at a time, and steps through them:
// ← / → or the side buttons, a swipe on touch screens, Home / End for the
// first and last; Esc, the close button or a click beside the photo closes.
// Used on the sequence and the cover photo of the text page.
//
// Each photo becomes keyboard-operable (Enter or Space opens it). While the
// viewer is open, focus stays inside it and the page behind doesn't scroll;
// on close, the page is left at the photo last viewed and focus returns to it.
// The viewer shows the photo's WebP set at window size and fetches the next
// one ahead. Without JavaScript the photos are simply the page.
//
//   <section data-controller="lightbox" data-lightbox-selector-value="figure img"
//            data-action="click->lightbox#openFrom keydown->lightbox#openFromKey">
//
// teardown() runs before Turbo caches the page (frontend/javascript/index.js).
export default class extends Controller {
  static values = { selector: { type: String, default: "figure img" } }

  connect() {
    this.images = Array.from(this.element.querySelectorAll(this.selectorValue))
    if (this.images.length === 0) return

    this.english = document.documentElement.lang === "en"
    this.images.forEach((img) => {
      img.tabIndex = 0
      img.setAttribute("role", "button")
      img.setAttribute("aria-label", `${this.label("Ampliar", "Enlarge")}: ${img.alt || this.label("fotografía", "photograph")}`)
      img.classList.add("lightbox-trigger")
    })
    this.onKey = this.onKey.bind(this)
    this.index = -1
    this.buildOverlay()
  }

  disconnect() {
    this.close()
    this.overlay?.remove()
  }

  teardown() {
    this.close()
  }

  label(es, en) {
    return this.english ? en : es
  }

  // Clicks and keys reach the section; only those on one of its photos open it.
  openFrom(event) {
    const i = this.images?.indexOf(event.target.closest(this.selectorValue)) ?? -1
    if (i < 0) return
    event.preventDefault()
    this.open(i)
  }

  openFromKey(event) {
    if (event.key !== "Enter" && event.key !== " ") return
    this.openFrom(event)
  }

  buildOverlay() {
    const o = document.createElement("div")
    o.className = "lightbox"
    o.hidden = true
    // Turbo leaves it out of the page it saves for the back button; the
    // restored page builds its own on connect.
    o.dataset.turboTemporary = ""
    o.setAttribute("role", "dialog")
    o.setAttribute("aria-modal", "true")
    o.setAttribute("aria-label", this.label("Visor de fotografías", "Photo viewer"))
    const single = this.images.length === 1
    o.innerHTML = `
      <p class="lightbox-counter" aria-live="polite"></p>
      <button class="lightbox-close" type="button" aria-label="${this.label("Cerrar", "Close")}">×</button>
      ${single ? "" : `
      <button class="lightbox-prev" type="button" aria-label="${this.label("Anterior", "Previous")}">←</button>
      <button class="lightbox-next" type="button" aria-label="${this.label("Siguiente", "Next")}">→</button>`}
      <figure class="lightbox-stage"><img alt="" decoding="async"></figure>
    `
    o.querySelector(".lightbox-close").addEventListener("click", () => this.close())
    o.querySelector(".lightbox-prev")?.addEventListener("click", () => this.go(-1))
    o.querySelector(".lightbox-next")?.addEventListener("click", () => this.go(1))
    o.addEventListener("click", (e) => { if (e.target === o || e.target.classList.contains("lightbox-stage")) this.close() })
    o.addEventListener("pointerdown", (e) => { this.swipeX = e.clientX })
    o.addEventListener("pointerup", (e) => {
      const dx = e.clientX - (this.swipeX ?? e.clientX)
      if (e.pointerType !== "mouse" && Math.abs(dx) > 50) this.go(dx < 0 ? 1 : -1)
      this.swipeX = null
    })
    document.body.appendChild(o)
    this.overlay = o
    this.imgEl = o.querySelector(".lightbox-stage img")
    this.counterEl = o.querySelector(".lightbox-counter")
    this.closeButton = o.querySelector(".lightbox-close")
  }

  open(i) {
    this.index = i
    this.show()
    this.overlay.hidden = false
    document.documentElement.classList.add("lightbox-open")
    document.addEventListener("keydown", this.onKey)
    this.closeButton.focus()
  }

  close() {
    if (!this.overlay || this.overlay.hidden) return
    this.overlay.hidden = true
    document.documentElement.classList.remove("lightbox-open")
    document.removeEventListener("keydown", this.onKey)
    const photo = this.images[this.index]
    if (photo) {
      const box = photo.getBoundingClientRect()
      if (box.bottom < 0 || box.top > window.innerHeight) photo.scrollIntoView({ block: "center" })
      photo.focus({ preventScroll: true })
    }
    this.index = -1
  }

  go(step) {
    if (this.index < 0 || this.images.length < 2) return
    this.index = (this.index + step + this.images.length) % this.images.length
    this.show()
  }

  show() {
    const photo = this.images[this.index]
    this.setPhoto(this.imgEl, photo)
    this.imgEl.alt = photo.alt || ""
    const pad = (n) => String(n).padStart(2, "0")
    this.counterEl.textContent = this.images.length > 1 ? `${pad(this.index + 1)} / ${pad(this.images.length)}` : ""
    // Fetch the next photo now, so stepping forward doesn't wait.
    if (this.images.length > 1) this.setPhoto(new Image(), this.images[(this.index + 1) % this.images.length])
  }

  // The photo's sizes live on the <picture>'s <source>s: use the WebP set at
  // window size, so the viewer doesn't enlarge a small rendition.
  setPhoto(img, photo) {
    const set = photo.closest("picture")?.querySelector('source[type="image/webp"]')?.srcset
    img.sizes = set ? "100vw" : ""
    img.srcset = set || ""
    img.src = photo.currentSrc || photo.src
  }

  onKey(event) {
    const keys = {
      Escape: () => this.close(),
      ArrowLeft: () => this.go(-1),
      ArrowRight: () => this.go(1),
      Home: () => { this.index = 0; this.show() },
      End: () => { this.index = this.images.length - 1; this.show() },
    }
    if (event.key === "Tab") return this.trapFocus(event)
    if (!keys[event.key]) return
    event.preventDefault()
    keys[event.key]()
  }

  trapFocus(event) {
    const buttons = Array.from(this.overlay.querySelectorAll("button"))
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (!this.overlay.contains(document.activeElement)) { event.preventDefault(); first.focus() }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }
}
