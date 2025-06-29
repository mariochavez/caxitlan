class Overlay < Bridgetown::Component
  def initialize(
    title:,
    text_fill_delay: 2000,
    min_display_time: 3000,
    auto_fade_out_delay: 6000,
    show_device_warning: true
  )
    @title = title
    @text_fill_delay = text_fill_delay
    @min_display_time = min_display_time
    @auto_fade_out_delay = auto_fade_out_delay
    @show_device_warning = show_device_warning
  end
end
