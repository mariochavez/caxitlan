class ExplorationNavigation < Bridgetown::Component
  def initialize(current_page:, total_pages: 10)
    @current_page = current_page
    @total_pages = total_pages
  end

  private

  attr_reader :current_page, :total_pages

  def previous_page
    current_page - 1 if current_page > 1
  end

  def next_page
    current_page + 1 if current_page < total_pages
  end

  def page_numbers
    %w[uno dos tres cuatro cinco seis siete ocho nueve diez]
  end

  def previous_path
    "/exploracion-#{page_numbers[previous_page - 1]}" if previous_page
  end

  def next_path
    "/exploracion-#{page_numbers[next_page - 1]}" if next_page
  end
end
