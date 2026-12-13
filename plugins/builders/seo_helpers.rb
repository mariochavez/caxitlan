# frozen_string_literal: true

# Titles, descriptions, canonical and language links, social cards and
# structured data for each page (spec: SEO and structured data, Social cards).
# A page says which it is with `seo:` in its front matter: home, secuencia,
# texto, exposicion or kit.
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
      when "secuencia"
        I18n.t("seo.secuencia.description", count: site.data.fotografias.size)
      when "exposicion"
        I18n.t("seo.exposicion.description",
               sede: e.dig("sede", "nombre"), fechas: helpers.exposicion_fechas,
               curaduria: e["curaduria"], festival: e.dig("festival", "nombre"))
      else
        I18n.t("seo.#{helpers.seo_key}.description", default: I18n.t("seo.home.description"))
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

    helper :canonical_url do
      absolute(helpers.view.resource.relative_url)
    end

    helper :og_image do
      share_image_for(helpers.seo_key)
    end

    helper :og_locale do
      LOCALES.fetch(site.locale.to_s)
    end

    helper :og_locale_alternate do
      LOCALES.except(site.locale.to_s).values.first
    end

    # JSON-LD for the page, escaped for a <script> element.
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
    alt.empty? ? "Caxitlán" : alt
  end

  # Home: the photo marked og: true; until one is chosen (open decision 6),
  # the first photo, cropped. Sequence: the first photo, whole, on the page
  # background. Exhibition: a room view once there is one. Others: home.
  def share_image_for(key)
    first = fotos.first
    home_foto = fotos.find { |f| f["og"] } || first
    image =
      case key
      when "secuencia" then manifest.dig(first["id"], "og_fit") && [manifest.dig(first["id"], "og_fit"), first]
      when "exposicion" then nil # room views arrive with the masters (open decision 4)
      end
    image ||= manifest.dig(home_foto["id"], "og") && [manifest.dig(home_foto["id"], "og"), home_foto]
    return unless image

    og, foto = image
    { "url" => absolute("/images/fotos/#{og["src"]}"), "width" => og["width"], "height" => og["height"],
      "alt" => foto_alt(foto) }
  end

  def author
    meta = site.metadata.author
    {
      "@type" => "Person",
      "name" => meta.name,
      "url" => meta.url,
      "sameAs" => [meta.instagram].reject { |url| url.to_s.empty? }
    }.reject { |_, value| value == [] }
  end

  def proyecto
    {
      "@type" => "CreativeWork",
      "name" => "Caxitlán",
      "url" => absolute(site.locale.to_s == "es" ? "/" : "/en/")
    }
  end

  def structured_data(key, helpers)
    case key
    when "home" then home_data
    when "secuencia" then gallery_data(helpers)
    when "exposicion" then exhibition_data(helpers)
    end
  end

  def home_data
    meta = site.metadata.project
    proyecto.merge(
      "@context" => "https://schema.org",
      "creator" => author,
      "dateCreated" => meta.year_started.to_s,
      "temporalCoverage" => "#{meta.year_started}/#{meta.year_ended}",
      "locationCreated" => { "@type" => "Place", "name" => "Colima, México" },
      "funder" => { "@type" => "Organization", "name" => meta.funder },
      "inLanguage" => site.locale.to_s,
      "image" => share_image_for("home")&.fetch("url")
    ).compact
  end

  def gallery_data(helpers)
    name = author["name"]
    {
      "@context" => "https://schema.org",
      "@type" => "ImageGallery",
      "name" => helpers.seo_title,
      "url" => helpers.canonical_url,
      "inLanguage" => site.locale.to_s,
      "creator" => author,
      "associatedMedia" => fotos.filter_map do |foto|
        entry = manifest[foto["id"]] or next
        largest = entry.dig("sizes", "sequence")&.last or next
        place = [foto["lugar"], foto["municipio"]].reject { |part| part.to_s.empty? || part.start_with?("[") }
        {
          "@type" => "ImageObject",
          "contentUrl" => absolute("/images/fotos/#{largest["webp"]}"),
          "url" => "#{helpers.canonical_url}##{foto["id"]}",
          "width" => entry["ancho"],
          "height" => entry["alto"],
          "caption" => foto_alt(foto),
          "creator" => author,
          "creditText" => name,
          "copyrightNotice" => "© #{name}",
          "contentLocation" => { "@type" => "Place", "name" => [*place, "Colima, México"].join(", ") },
          "dateCreated" => foto["fecha"].to_s.empty? ? nil : foto["fecha"].to_s
        }.compact
      end
    }
  end

  def exhibition_data(helpers)
    e = site.data.exposicion
    sede = e["sede"]
    {
      "@context" => "https://schema.org",
      "@type" => "ExhibitionEvent",
      "name" => e["titulo"],
      "url" => helpers.canonical_url,
      "description" => helpers.seo_description,
      "startDate" => helpers.exposicion_inicio.iso8601,
      "endDate" => helpers.exposicion_fin.iso8601,
      "eventAttendanceMode" => "https://schema.org/OfflineEventAttendanceMode",
      "eventStatus" => "https://schema.org/EventScheduled",
      "isAccessibleForFree" => true,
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
      "organizer" => { "@type" => "Organization", "name" => sede["institucion"] },
      "superEvent" => { "@type" => "Event", "name" => e.dig("festival", "nombre") },
      "workFeatured" => proyecto.merge("creator" => author),
      "image" => share_image_for("exposicion")&.fetch("url")
    }.compact
  end
end
