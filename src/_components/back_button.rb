class BackButton < Bridgetown::Component
  def initialize(href: "/", size: "default", icon: "x")
    @href = href
    @size = size
    @icon = icon
  end
end
