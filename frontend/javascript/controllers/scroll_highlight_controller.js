import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["item", "scrollContainer"]
  static classes = ["active", "inactive"]

  connect() {
    // Find the scrollable container - if we have a target, use it, otherwise look for the scrollable child
    this.scrollContainer = this.hasScrollContainerTarget
      ? this.scrollContainerTarget
      : this.element.querySelector('.overflow-x-auto, .overflow-y-auto, [class*="overflow-"]');

    if (!this.scrollContainer) {
      this.scrollContainer = this.element;
    }

    // Set initial state for all items
    this.itemTargets.forEach(item => {
      if (this.hasInactiveClass) {
        item.classList.add(...this.inactiveClasses)
      }
    })

    // Track current index
    this.currentIndex = 0

    // Bind handlers
    this.handleScrollHandler = this.throttle(this.updateOpacity.bind(this), 50)
    this.handleKeydownHandler = this.handleKeydown.bind(this)

    // Add event listeners to the correct scrollable element
    this.scrollContainer.addEventListener('scroll', this.handleScrollHandler)
    this.scrollContainer.addEventListener('keydown', this.handleKeydownHandler)

    // Make the container focusable
    this.scrollContainer.setAttribute('tabindex', '0')

    // Initial update
    setTimeout(() => {
      this.updateOpacity()
    }, 100)
  }

  disconnect() {
    if (this.scrollContainer) {
      this.scrollContainer.removeEventListener('scroll', this.handleScrollHandler)
      this.scrollContainer.removeEventListener('keydown', this.handleKeydownHandler)
    }
  }

  handleKeydown(event) {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        this.navigateToPrevious()
        break
      case 'ArrowRight':
        event.preventDefault()
        this.navigateToNext()
        break
    }
  }

  navigateToPrevious() {
    if (this.currentIndex > 0) {
      this.currentIndex--
      this.scrollToItem(this.currentIndex)
    }
  }

  navigateToNext() {
    if (this.currentIndex < this.itemTargets.length - 1) {
      this.currentIndex++
      this.scrollToItem(this.currentIndex)
    }
  }

  scrollToItem(index) {
    const item = this.itemTargets[index]
    if (item) {
      item.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      })
    }
  }

  updateOpacity() {
    const containerRect = this.scrollContainer.getBoundingClientRect()
    const containerCenter = containerRect.left + containerRect.width / 2

    let closestItem = null
    let closestDistance = Infinity
    let closestIndex = 0

    // First pass: find the closest item to center
    this.itemTargets.forEach((item, index) => {
      const itemRect = item.getBoundingClientRect()
      const itemCenter = itemRect.left + itemRect.width / 2
      const distance = Math.abs(containerCenter - itemCenter)

      if (distance < closestDistance) {
        closestDistance = distance
        closestItem = item
        closestIndex = index
      }
    })

    // Second pass: apply classes
    this.itemTargets.forEach((item, index) => {
      // Remove all classes first
      if (this.hasActiveClass) {
        item.classList.remove(...this.activeClasses)
      }
      if (this.hasInactiveClass) {
        item.classList.remove(...this.inactiveClasses)
      }

      // Apply appropriate classes
      // Consider an item "centered" if it's within 100px of center
      if (index === closestIndex && closestDistance < 100) {
        if (this.hasActiveClass) {
          item.classList.add(...this.activeClasses)
        }
      } else {
        if (this.hasInactiveClass) {
          item.classList.add(...this.inactiveClasses)
        }
      }
    })

    // Update current index
    this.currentIndex = closestIndex
  }

  throttle(func, wait) {
    let timeout
    let lastTime = 0

    return function executedFunction(...args) {
      const now = Date.now()
      const remaining = wait - (now - lastTime)

      const later = () => {
        lastTime = Date.now()
        timeout = null
        func(...args)
      }

      if (remaining <= 0 || remaining > wait) {
        if (timeout) {
          clearTimeout(timeout)
          timeout = null
        }
        lastTime = now
        func(...args)
      } else if (!timeout) {
        timeout = setTimeout(later, remaining)
      }
    }
  }
}
