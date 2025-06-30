class ExplorationBuilder < Bridgetown::Builder
  Bridgetown::Hooks.register :site, :post_read do |site|
    Bridgetown.logger.info "Plugin", "Generating exploration pages..."

    exploration_names = %w[uno dos tres cuatro cinco seis siete ocho nueve diez]

    exploration_names.each_with_index do |name, index|
      next unless site.data.exploraciones && site.data.exploraciones[name]

      Bridgetown.logger.info "Plugin", "Creating page: exploracion-#{name}"

      # Create a new page
      page = Bridgetown::GeneratedPage.new(site, site.source, "", "exploracion-#{name}.html")
      page.data["layout"] = "exploration"
      page.data["title"] = "Exploración #{name.capitalize} | Caxitlán"
      page.data["body_class"] = "exploration bg-white"
      page.data["image"] = "/images/caxitlan-cover.jpg"
      page.data["exploration_name"] = name
      page.data["exploration_data"] = site.data.exploraciones[name]

      # Set the content
      page.content = <<~ERB
        <% site.data.exploraciones.#{name}.items.each do |item| %>
          <%= render ExplorationItem.new(item: item) %>
        <% end %>
      ERB

      site.generated_pages << page
    end
  end
end
