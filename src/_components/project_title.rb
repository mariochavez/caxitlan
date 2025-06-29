class ProjectTitle < Bridgetown::Component
  def initialize(
    text: "CAXITLÁN",
    size: "default", # default, large, small
    color: "text-gray-700",
    position: nil
  )
    @text = text
    @size = size
    @color = color
    @position = position
  end

  private

  def size_classes
    case @size
    when "large"
      "text-6xl md:text-7xl lg:text-8xl tracking-[0.7rem] md:tracking-[0.9rem] lg:tracking-[1.1rem]"
    when "small"
      "text-2xl md:text-3xl lg:text-4xl tracking-[0.15rem] md:tracking-[0.2rem] lg:tracking-[0.25rem]"
    else
      "text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-[0.3rem] sm:tracking-[0.5rem] md:tracking-[0.7rem] lg:tracking-[0.9rem] xl:tracking-[1.1rem]"
    end
  end
end
