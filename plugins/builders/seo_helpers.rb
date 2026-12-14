# frozen_string_literal: true

# Titles, descriptions, canonical and language links, social cards and
# structured data for each page (spec: SEO and structured data, Social cards).
# A page says which it is with `seo:` in its front matter: home, secuencia,
# texto, exposicion, kit, error404 or error500. `noindex: true` keeps a page
# out of search (no canonical or language links either).
class Builders::SeoHelpers < SiteBuilder
  LOCALES = { "es" => "es_MX", "en" => "en_US" }.freeze

  def build
    helper :seo_key do
      helpers.view.resource.data.seo || "default"
    end

    helper :seo_title do
      I18n.t("seo.#{helpers.seo_key}.title", default: I18n.t("seo.default.title"))
    end

    # The share card can say "En sala" while the show is open.
    helper :og_title do
      if helpers.seo_key == "exposicion" && helpers.exposicion_estado == :en_sala
        I18n.t("seo.exposicion.title_en_sala")
      else
        helpers.seo_title
      end
    end

    helper :seo_description do
      e = site.data.exposicion
      case helpers.seo_key
      when "home", "secuencia"
        I18n.t("seo.#{helpers.seo_key}.description", count: site.data.fotografias.size)
      when "exposicion"
        I18n.t("seo.exposicion.description",
               sede: e.dig("sede", "nombre"), fechas: helpers.exposicion_fechas,
               curaduria: e["curaduria"], festival: e.dig("festival", "nombre"))
      else
        I18n.t("seo.#{helpers.seo_key}.description",
               default: I18n.t("seo.home.description", count: site.data.fotografias.size))
      end
    end

    # Absolute URLs of this page in each language: { "es" => …, "en" => … }
    helper :page_urls do
      resource = helpers.view.resource
      own = absolute(resource.relative_url)
      other = resource.data.translation && absolute(resource.data.translation)
      if site.locale.to_s == "es"
        { "es" => own, "en" => other }.compact
      else
        { "en" => own, "es" => other }.compact
      end
    end

    helper :noindex? do
      helpers.view.resource.data.noindex == true
    end

    helper :canonical_url do
      absolute(helpers.view.resource.relative_url)
    end

    helper :og_image do
      card_for(helpers.seo_key) || share_image_for(helpers.seo_key)
    end

    helper :og_locale do
      LOCALES.fetch(site.locale.to_s)
    end

    helper :og_locale_alternate do
      LOCALES.except(site.locale.to_s).values.first
    end

    # JSON-LD for the page, escaped for a <script> element.
    helper :portfolio_project_url do
      portfolio_project_url
    end

    helper :structured_data_json do
      data = structured_data(helpers.seo_key, helpers)
      data && JSON.generate(data).gsub("</", "<\\/")
    end
  end

  private

  def absolute(path)
    "#{site.config.url.chomp("/")}#{path}"
  end

  def manifest
    site.data.imagenes || {}
  end

  def fotos
    site.data.fotografias
  end

  def foto_alt(foto)
    alt = foto["alt_#{site.locale}"].to_s
    alt.empty? ? I18n.t("seo.imagen_alt") : alt
  end

  def foto_caption(foto)
    alt = foto["alt_#{site.locale}"].to_s
    return alt unless alt.empty?

    I18n.t("seo.foto_caption", numero: foto["id"], total: fotos.size)
  end

  # Caxitlán's page in the author's portfolio, in the page's language.
  def portfolio_project_url
    base = site.metadata.author.url.to_s.chomp("/")
    site.locale.to_s == "en" ? "#{base}/en/projects/caxitlan/" : "#{base}/projects/caxitlan/"
  end

  def home_url
    absolute(site.locale.to_s == "es" ? "/" : "/en/")
  end

  # The photograph behind each page (structured data, and og:image when no
  # card has been drawn).
  # Home: the photo marked og: true; until one is chosen (open decision 6),
  # the first photo, cropped. Sequence: the first photo, whole, on the page
  # background. Texto: the photo marked compartir: texto. Exhibition: a room
  # view once there is one (open decision 4). Others: the home image.
  def share_image_for(key)
    first = fotos.first
    home_foto = fotos.find { |f| f["og"] } || first
    image =
      case key
      when "secuencia" then share_pair(first, "og_fit")
      when "texto" then (foto = fotos.find { |f| f["compartir"] == "texto" }) && share_pair(foto, "og")
      end
    image ||= share_pair(home_foto, "og")
    return unless image

    og, foto = image
    { "url" => absolute("/images/fotos/#{og["src"]}"), "width" => og["width"], "height" => og["height"],
      "type" => "image/jpeg", "alt" => foto_alt(foto) }
  end

  # The designed share card for a page and language (lib/tasks/tarjetas.rake);
  # pages without their own card (press kit, errors) use the home card.
  def card_for(key)
    cards = site.data.tarjetas or return
    card = cards.dig(key, site.locale.to_s) || cards.dig("home", site.locale.to_s) or return
    { "url" => absolute("/images/tarjetas/#{card["src"]}"), "width" => card["width"], "height" => card["height"],
      "type" => "image/jpeg", "alt" => I18n.t("seo.tarjeta_alt") }
  end

  def share_pair(foto, key)
    og = manifest.dig(foto["id"], key)
    og && [og, foto]
  end

  # Shared entities, linked by @id so search engines see one author and one
  # project across pages.
  def author_id = absolute("/#autor")
  def project_id = "#{home_url}#proyecto"
  def website_id = absolute("/#sitio")

  def author
    meta = site.metadata.author
    {
      "@type" => "Person",
      "@id" => author_id,
      "name" => meta.name,
      "url" => meta.url,
      "jobTitle" => site.locale.to_s == "es" ? "Fotógrafo" : "Photographer",
      "sameAs" => [meta.url, meta.instagram].reject { |url| url.to_s.empty? }
    }
  end

  def proyecto
    meta = site.metadata.project
    {
      "@type" => "CreativeWork",
      "@id" => project_id,
      "name" => "Caxitlán",
      "url" => home_url,
      "sameAs" => portfolio_project_url,
      "description" => I18n.t("seo.home.description", count: fotos.size),
      "genre" => I18n.t("seo.genero"),
      "creator" => { "@id" => author_id },
      "dateCreated" => meta.year_started.to_s,
      "temporalCoverage" => "#{meta.year_started}/#{meta.year_ended}",
      "locationCreated" => colima,
      "contentLocation" => colima,
      "funder" => { "@type" => "GovernmentOrganization", "name" => meta.funder },
      "inLanguage" => site.locale.to_s,
      "image" => share_image_for("home")&.fetch("url")
    }.compact
  end

  def colima
    {
      "@type" => "Place",
      "name" => "Colima, México",
      "address" => { "@type" => "PostalAddress", "addressRegion" => "Colima", "addressCountry" => "MX" }
    }
  end

  def graph(*nodes)
    { "@context" => "https://schema.org", "@graph" => nodes }
  end

  def structured_data(key, helpers)
    return if helpers.noindex?

    case key
    when "home" then graph(website, proyecto, author)
    when "secuencia" then graph(gallery_data(helpers), author)
    when "texto" then graph(about_data(helpers), proyecto, author)
    when "exposicion" then graph(exhibition_data(helpers), author)
    end
  end

  def website
    {
      "@type" => "WebSite",
      "@id" => website_id,
      "name" => "Caxitlán",
      "alternateName" => "caxitlan.org",
      "url" => absolute("/"),
      "inLanguage" => %w[es en],
      "publisher" => { "@id" => author_id }
    }
  end

  def about_data(helpers)
    {
      "@type" => "AboutPage",
      "name" => helpers.seo_title,
      "url" => helpers.canonical_url,
      "description" => helpers.seo_description,
      "inLanguage" => site.locale.to_s,
      "isPartOf" => { "@id" => website_id },
      "about" => { "@id" => project_id },
      "author" => { "@id" => author_id },
      "primaryImageOfPage" => share_image_for("texto")&.fetch("url")
    }.compact
  end

  def gallery_data(helpers)
    name = site.metadata.author.name
    {
      "@type" => "ImageGallery",
      "name" => helpers.seo_title,
      "url" => helpers.canonical_url,
      "description" => helpers.seo_description,
      "inLanguage" => site.locale.to_s,
      "isPartOf" => { "@id" => website_id },
      "about" => { "@id" => project_id },
      "creator" => { "@id" => author_id },
      "associatedMedia" => fotos.filter_map do |foto|
        entry = manifest[foto["id"]] or next
        largest = entry.dig("sizes", "sequence")&.last or next
        {
          "@type" => "ImageObject",
          "contentUrl" => absolute("/images/fotos/#{largest["webp"]}"),
          "url" => "#{helpers.canonical_url}##{foto["id"]}",
          "width" => entry["ancho"],
          "height" => entry["alto"],
          "caption" => foto_caption(foto),
          "creator" => { "@id" => author_id },
          "creditText" => name,
          "copyrightNotice" => "© #{name}",
          "contentLocation" => colima
        }
      end
    }
  end

  def exhibition_data(helpers)
    e = site.data.exposicion
    sede = e["sede"]
    {
      "@type" => "ExhibitionEvent",
      "name" => e["titulo"],
      "url" => helpers.canonical_url,
      "description" => helpers.seo_description,
      "inLanguage" => site.locale.to_s,
      "startDate" => helpers.exposicion_inicio.iso8601,
      "endDate" => helpers.exposicion_fin.iso8601,
      "eventAttendanceMode" => "https://schema.org/OfflineEventAttendanceMode",
      "eventStatus" => "https://schema.org/EventScheduled",
      "isAccessibleForFree" => true,
      "offers" => {
        "@type" => "Offer",
        "price" => "0",
        "priceCurrency" => "MXN",
        "availability" => "https://schema.org/InStock",
        "validFrom" => helpers.exposicion_inicio.iso8601,
        "url" => helpers.canonical_url
      },
      "location" => {
        "@type" => "Place",
        "name" => sede["nombre"],
        "address" => {
          "@type" => "PostalAddress",
          "streetAddress" => "#{sede["calle"]}, #{sede["colonia"]}",
          "addressLocality" => sede["ciudad"],
          "addressRegion" => sede["region"],
          "addressCountry" => sede["pais"]
        }
      },
      "organizer" => { "@type" => "Organization", "name" => sede["institucion"], "url" => sede["url"] }.compact,
      "performer" => { "@id" => author_id },
      "superEvent" => { "@type" => "Event", "name" => e.dig("festival", "nombre") },
      "workFeatured" => { "@id" => project_id, "@type" => "CreativeWork", "name" => "Caxitlán", "url" => home_url },
      "image" => share_image_for("exposicion")&.fetch("url")
    }.compact
  end
end
