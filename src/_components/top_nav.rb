class TopNav < Bridgetown::Component
  # Renders the top nav component template
  #
  # @return [String] Rendered component
  def call
    render(TopNav::Template.new)
  end

  # Template class for the TopNav component
  class Template < Bridgetown::Component
    # No initialization parameters needed
  end
end
