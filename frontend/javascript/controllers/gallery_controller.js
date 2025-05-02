import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    photos: Array
  }

  connect() {
    console.log("Photo controller connected")

    // Bind event handlers to preserve the 'this' context
    this.pageshowHandler = this.pageshowHandler.bind(this);
    this.turboLoadHandler = this.turboLoadHandler.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
    this.handleTouchCancel = this.handleTouchCancel.bind(this);

    // Initialize the component
    this.createPhotoFrames();
    this.centerCanvas();
    this.setupDragNavigation();

    // Add event listeners
    window.addEventListener('pageshow', this.pageshowHandler);
    document.addEventListener('turbo:load', this.turboLoadHandler);
  }

  // Event handler for pageshow event
  pageshowHandler(event) {
    // If the page is loaded from cache (back button navigation)
    if (event.persisted) {
      this.centerCanvas();
    }
  }

  // Event handler for turbo:load event
  turboLoadHandler() {
    this.centerCanvas();
  }

  disconnect() {
    console.log("Photo controller disconnected");

    // Clean up event listeners from window/document
    window.removeEventListener('pageshow', this.pageshowHandler);
    document.removeEventListener('turbo:load', this.turboLoadHandler);

    // Clean up mouse event handlers
    document.removeEventListener('mousedown', this.handleMouseDown);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('mouseleave', this.handleMouseLeave);

    // Clean up touch event handlers
    document.removeEventListener('touchstart', this.handleTouchStart);
    document.removeEventListener('touchmove', this.handleTouchMove);
    document.removeEventListener('touchend', this.handleTouchEnd);
    document.removeEventListener('touchcancel', this.handleTouchCancel);

    // Reset cursor style if needed
    document.body.classList.remove('cursor-grabbing');
    document.body.classList.remove('cursor-grab');

    // Clean up animation frames
    if (this.smoothScrollCleanup) {
      this.smoothScrollCleanup();
    }

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.smoothScrollFrameId) {
      cancelAnimationFrame(this.smoothScrollFrameId);
      this.smoothScrollFrameId = null;
    }
  }

  createPhotoFrames() {
    this.photosValue.forEach(photo => {
      const frame = document.createElement('div')
      frame.className = 'photo-frame'
      frame.style.left = `${photo.x}px`
      frame.style.top = `${photo.y}px`

      // Set dimensions based on aspect ratio
      if (photo.aspect_ratio === 'portrait') {
        frame.style.width = '290px'
        frame.style.height = '360px'
      } else {
        // For landscape photos
        frame.style.width = '360px'
        frame.style.height = '290px'
      }

      const img = document.createElement('img')
      img.src = photo.image
      img.alt = photo.title

      const content = document.createElement('div')
      content.className = 'photo-content'

      const title = document.createElement('h2')
      title.className = 'photo-title'
      title.textContent = photo.title

      const description = document.createElement('p')
      description.className = 'photo-description'
      description.textContent = photo.description

      content.appendChild(title)
      content.appendChild(description)
      frame.appendChild(img)
      frame.appendChild(content)

      this.canvasTarget.appendChild(frame)
    })
  }

  centerCanvas() {
    // Schedule the centering with a slight delay to ensure DOM is fully loaded
    setTimeout(() => {
      // Calculate the center position - updated for the 25% larger canvas
      const canvasWidth = 3750  // 25% increase from 3000
      const canvasHeight = 2700 // 25% increase from 2160
      const centerX = (canvasWidth / 2) - (window.innerWidth / 2)
      const centerY = (canvasHeight / 2) - (window.innerHeight / 2)

      // Scroll to center with auto behavior to avoid animation conflicts
      window.scrollTo({
        left: centerX,
        top: centerY,
        behavior: 'auto'
      })
    }, 100)
  }

  setupDragNavigation() {
    // We'll use the document as our draggable area
    this.isDragging = false;
    this.isThresholdMet = false; // Flag to check if movement threshold is met
    this.startX = 0;
    this.startY = 0;
    this.scrollStartX = 0;
    this.scrollStartY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.lastTimestamp = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.animationFrameId = null;
    this.smoothScrollFrameId = null;
    this.damping = 0.95;
    this.moveThreshold = 5; // Pixel threshold before confirming drag
    this.smoothingFactor = 0.3; // Adjust this value between 0 and 1 (higher = smoother but less responsive)

    // Track the current target position
    this.currentTargetX = 0;
    this.currentTargetY = 0;

    // Animation loop for continuous smooth scrolling
    const smoothScrollLoop = () => {
      if (this.isDragging && this.isThresholdMet) {
        // Get current position
        const currentX = window.scrollX;
        const currentY = window.scrollY;

        // Calculate the distance to move with smoothing
        const moveX = (this.currentTargetX - currentX) * this.smoothingFactor;
        const moveY = (this.currentTargetY - currentY) * this.smoothingFactor;

        // Apply the scroll if there's any significant movement
        if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) {
          window.scrollBy(moveX, moveY);
        }
      }

      // Continue the animation loop
      this.smoothScrollFrameId = requestAnimationFrame(smoothScrollLoop);
    };

    // Start the animation loop
    this.smoothScrollFrameId = requestAnimationFrame(smoothScrollLoop);

    // Clean up animation when component disconnects
    this.smoothScrollCleanup = () => {
      if (this.smoothScrollFrameId) {
        cancelAnimationFrame(this.smoothScrollFrameId);
        this.smoothScrollFrameId = null;
      }
    };

    // Grab cursor styling
    document.body.classList.add('cursor-grab');

    // Add event listeners
    document.addEventListener('mousedown', this.handleMouseDown, { passive: false });
    document.addEventListener('mousemove', this.handleMouseMove, { passive: false });
    document.addEventListener('mouseup', this.handleMouseUp);
    document.addEventListener('mouseleave', this.handleMouseLeave);

    document.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    document.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    document.addEventListener('touchend', this.handleTouchEnd);
    document.addEventListener('touchcancel', this.handleTouchCancel);
  }

  // Mouse event handlers
  handleMouseDown(e) {
    // Avoid dragging when clicking on interactive elements
    if (e.target.closest('a, button, .title-frame, .photo-content')) {
      return;
    }

    // Only initialize dragging state, don't start drag yet
    this.isDragging = true;
    this.isThresholdMet = false;

    this.startX = e.clientX;
    this.startY = e.clientY;
    this.scrollStartX = window.scrollX;
    this.scrollStartY = window.scrollY;

    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastTimestamp = Date.now();

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    e.preventDefault();
  }

  handleMouseMove(e) {
    if (!this.isDragging) return;

    // Calculate distance moved
    const dx = Math.abs(e.clientX - this.startX);
    const dy = Math.abs(e.clientY - this.startY);

    // Check if movement threshold is met
    if (!this.isThresholdMet) {
      if (dx > this.moveThreshold || dy > this.moveThreshold) {
        this.isThresholdMet = true;
        document.body.classList.remove('cursor-grab');
        document.body.classList.add('cursor-grabbing');
      } else {
        // Don't scroll yet if threshold not met
        return;
      }
    }

    const now = Date.now();
    const timeElapsed = now - this.lastTimestamp;

    if (timeElapsed > 0) {
      this.velocityX = (this.lastX - e.clientX) / timeElapsed * 15;
      this.velocityY = (this.lastY - e.clientY) / timeElapsed * 15;
    }

    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastTimestamp = now;

    // Update target position - the animation loop will handle the actual scrolling
    this.currentTargetX = this.scrollStartX - (e.clientX - this.startX);
    this.currentTargetY = this.scrollStartY - (e.clientY - this.startY);

    e.preventDefault();
  }

  handleMouseUp() {
    if (this.isDragging) {
      this.isDragging = false;
      document.body.classList.remove('cursor-grabbing');
      document.body.classList.add('cursor-grab');

      // Only apply inertia if threshold was met
      if (this.isThresholdMet) {
        this.applyInertia(this.velocityX, this.velocityY, this.damping);
      }
    }
  }

  handleMouseLeave() {
    if (this.isDragging) {
      this.isDragging = false;
      document.body.classList.remove('cursor-grabbing');
      document.body.classList.add('cursor-grab');
    }
  }

  // Touch event handlers
  handleTouchStart(e) {
    // Don't handle multi-touch or touches on interactive elements
    if (e.touches.length !== 1 || e.target.closest('a, button, .title-frame, .photo-content')) {
      return;
    }

    const touch = e.touches[0];

    this.isDragging = true;
    this.isThresholdMet = false;
    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.scrollStartX = window.scrollX;
    this.scrollStartY = window.scrollY;

    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
    this.lastTimestamp = Date.now();

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  handleTouchMove(e) {
    if (!this.isDragging || e.touches.length !== 1) return;

    const touch = e.touches[0];

    // Calculate distance moved
    const dx = Math.abs(touch.clientX - this.startX);
    const dy = Math.abs(touch.clientY - this.startY);

    // Check if movement threshold is met
    if (!this.isThresholdMet) {
      if (dx > this.moveThreshold || dy > this.moveThreshold) {
        this.isThresholdMet = true;
      } else {
        // Don't scroll yet if threshold not met
        return;
      }
    }

    const now = Date.now();
    const timeElapsed = now - this.lastTimestamp;

    if (timeElapsed > 0) {
      this.velocityX = (this.lastX - touch.clientX) / timeElapsed * 15;
      this.velocityY = (this.lastY - touch.clientY) / timeElapsed * 15;
    }

    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
    this.lastTimestamp = now;

    // Update target position - the animation loop will handle the actual scrolling
    this.currentTargetX = this.scrollStartX - (touch.clientX - this.startX);
    this.currentTargetY = this.scrollStartY - (touch.clientY - this.startY);

    e.preventDefault();
  }

  handleTouchEnd() {
    if (this.isDragging) {
      this.isDragging = false;

      // Only apply inertia if threshold was met
      if (this.isThresholdMet) {
        this.applyInertia(this.velocityX, this.velocityY, this.damping);
      }
    }
  }

  handleTouchCancel() {
    this.isDragging = false;
  }

  applyInertia(velocityX, velocityY, damping) {
    // Reset the dragging state
    this.isThresholdMet = false;

    // Set initial velocity
    let currentVelocityX = velocityX;
    let currentVelocityY = velocityY;

    // Store current position
    let lastScrollX = window.scrollX;
    let lastScrollY = window.scrollY;

    const animate = () => {
      // Apply damping to slow down the velocity
      currentVelocityX *= damping;
      currentVelocityY *= damping;

      // Stop when velocity is negligible
      if (Math.abs(currentVelocityX) < 0.2 && Math.abs(currentVelocityY) < 0.2) {
        if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
        return;
      }

      // Apply smooth scroll with inertia
      window.scrollBy(currentVelocityX, currentVelocityY);

      // Detect if we actually moved (hitting boundaries will prevent movement)
      const newScrollX = window.scrollX;
      const newScrollY = window.scrollY;

      // Check if we've hit boundaries
      if (newScrollX === lastScrollX || newScrollX <= 0 || newScrollX >= document.documentElement.scrollWidth - window.innerWidth) {
        currentVelocityX = 0;
      }

      if (newScrollY === lastScrollY || newScrollY <= 0 || newScrollY >= document.documentElement.scrollHeight - window.innerHeight) {
        currentVelocityY = 0;
      }

      // Update last position
      lastScrollX = newScrollX;
      lastScrollY = newScrollY;

      // Continue animation
      this.animationFrameId = requestAnimationFrame(animate);
    };

    // Start the inertia animation
    this.animationFrameId = requestAnimationFrame(animate);
  }
}
