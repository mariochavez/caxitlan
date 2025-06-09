import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas", "box"]

  connect() {
    // this.isDragging = false
    // this.startX = 0
    // this.startY = 0
    // this.scrollLeft = 0
    // this.scrollTop = 0
    // this.momentum = { x: 0, y: 0 }
    // this.lastX = 0
    // this.lastY = 0
    this.animationId = null

    // Set up dragging for viewport navigation
    // this.setupViewportDragging()

    // Set up box interactions
    this.setupBoxInteractions()

    // Center viewport on load
    // this.centerViewport()
    this.centerOnBox2()
  }

  // setupViewportDragging() {
  //   const container = this.element
  //
  //   // Add will-change for better performance
  //   container.style.willChange = 'scroll-position'
  //
  //   container.addEventListener('mousedown', (e) => {
  //     // Only drag if clicking on background, not on boxes
  //     if (e.target.closest('.viewport-box')) return
  //
  //     this.isDragging = true
  //     container.classList.add('is-dragging')
  //
  //     // Use clientX/Y for more accurate positioning
  //     this.startX = e.clientX
  //     this.startY = e.clientY
  //     this.lastX = e.clientX
  //     this.lastY = e.clientY
  //     this.scrollLeft = container.scrollLeft
  //     this.scrollTop = container.scrollTop
  //
  //     // Reset momentum
  //     this.momentum = { x: 0, y: 0 }
  //
  //     // Cancel any ongoing momentum animation
  //     if (this.animationId) {
  //       cancelAnimationFrame(this.animationId)
  //       this.animationId = null
  //     }
  //
  //     // Prevent text selection while dragging
  //     e.preventDefault()
  //   })
  //
  //   container.addEventListener('mouseleave', () => {
  //     if (this.isDragging) {
  //       this.isDragging = false
  //       container.classList.remove('is-dragging')
  //       this.applyMomentum()
  //     }
  //   })
  //
  //   container.addEventListener('mouseup', () => {
  //     if (this.isDragging) {
  //       this.isDragging = false
  //       container.classList.remove('is-dragging')
  //       this.applyMomentum()
  //     }
  //   })
  //
  //   container.addEventListener('mousemove', (e) => {
  //     if (!this.isDragging) return
  //     e.preventDefault()
  //
  //     // Calculate movement delta
  //     const deltaX = e.clientX - this.startX
  //     const deltaY = e.clientY - this.startY
  //
  //     // Calculate velocity for momentum
  //     this.momentum.x = e.clientX - this.lastX
  //     this.momentum.y = e.clientY - this.lastY
  //
  //     this.lastX = e.clientX
  //     this.lastY = e.clientY
  //
  //     // Apply movement without multiplier for 1:1 dragging
  //     container.scrollLeft = this.scrollLeft - deltaX
  //     container.scrollTop = this.scrollTop - deltaY
  //   })
  //
  //   // Prevent default drag behavior on images/links
  //   container.addEventListener('dragstart', (e) => {
  //     e.preventDefault()
  //   })
  //
  //   // Touch support for mobile with smoother handling
  //   let touchStartX, touchStartY, touchScrollLeft, touchScrollTop
  //
  //   container.addEventListener('touchstart', (e) => {
  //     if (e.target.closest('.viewport-box')) return
  //
  //     const touch = e.touches[0]
  //     touchStartX = touch.clientX
  //     touchStartY = touch.clientY
  //     touchScrollLeft = container.scrollLeft
  //     touchScrollTop = container.scrollTop
  //
  //     // Reset momentum
  //     this.momentum = { x: 0, y: 0 }
  //
  //     // Add dragging class for visual feedback
  //     container.classList.add('is-dragging')
  //   }, { passive: true })
  //
  //   container.addEventListener('touchend', () => {
  //     container.classList.remove('is-dragging')
  //     this.applyMomentum()
  //   })
  //
  //   container.addEventListener('touchmove', (e) => {
  //     if (!touchStartX || !touchStartY) return
  //
  //     const touch = e.touches[0]
  //     const deltaX = touch.clientX - touchStartX
  //     const deltaY = touch.clientY - touchStartY
  //
  //     container.scrollLeft = touchScrollLeft - deltaX
  //     container.scrollTop = touchScrollTop - deltaY
  //   }, { passive: true })
  // }
  //
  // applyMomentum() {
  //   const container = this.element
  //   const friction = 0.95
  //   const minVelocity = 0.5
  //
  //   const animate = () => {
  //     // Apply friction
  //     this.momentum.x *= friction
  //     this.momentum.y *= friction
  //
  //     // Stop if velocity is too low
  //     if (Math.abs(this.momentum.x) < minVelocity && Math.abs(this.momentum.y) < minVelocity) {
  //       this.animationId = null
  //       return
  //     }
  //
  //     // Apply momentum to scroll
  //     container.scrollLeft -= this.momentum.x
  //     container.scrollTop -= this.momentum.y
  //
  //     // Continue animation
  //     this.animationId = requestAnimationFrame(animate)
  //   }
  //
  //   this.animationId = requestAnimationFrame(animate)
  // }

  setupBoxInteractions() {
    this.boxTargets.forEach(box => {
      box.addEventListener('click', (e) => {
        e.stopPropagation()
        this.handleBoxClick(box)
      })

      box.addEventListener('mouseenter', () => {
        // Extract current rotation and apply scale
        const currentTransform = box.style.transform
        const rotationMatch = currentTransform.match(/rotate\((-?\d+)deg\)/)
        const rotation = rotationMatch ? rotationMatch[1] : 0

        box.style.transform = `rotate(${rotation}deg) scale(1.02)`
        box.style.zIndex = '10'
      })

      box.addEventListener('mouseleave', () => {
        // Extract current rotation and remove scale
        const currentTransform = box.style.transform
        const rotationMatch = currentTransform.match(/rotate\((-?\d+)deg\)/)
        const rotation = rotationMatch ? rotationMatch[1] : 0

        box.style.transform = `rotate(${rotation}deg)`
        box.style.zIndex = '1'
      })
    })
  }

  handleBoxClick(box) {
    const boxId = box.dataset.boxId
    const contentType = box.dataset.contentType

    // Dispatch custom event for box interaction
    this.dispatch('box-clicked', {
      detail: {
        boxId,
        contentType
      }
    })

    // You can add lightbox or modal functionality here
    console.log(`Box ${boxId} clicked - Type: ${contentType}`)
  }

  centerViewport() {
    const container = this.element
    const canvas = this.canvasTarget

    // Calculate center position
    const centerX = (canvas.offsetWidth - container.offsetWidth) / 2
    const centerY = (canvas.offsetHeight - container.offsetHeight) / 2

    // Smooth scroll to center
    container.scrollTo({
      left: centerX,
      top: centerY,
      behavior: 'smooth'
    })
  }

  centerOnBox2() {
    // Wait a bit for initial render to complete
    setTimeout(() => {
      this.scrollToBox('box-2')
    }, 100)
  }

  // Public method to scroll to a specific box
  scrollToBox(boxId) {
    const box = this.boxTargets.find(b => b.dataset.boxId === boxId)
    if (!box) return

    const container = this.element
    const boxRect = box.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()

    const targetX = box.offsetLeft - (containerRect.width / 2) + (boxRect.width / 2)
    const targetY = box.offsetTop - (containerRect.height / 2) + (boxRect.height / 2)

    // Smooth scroll to box
    container.scrollTo({
      left: targetX,
      top: targetY,
      behavior: 'smooth'
    })
  }
}
