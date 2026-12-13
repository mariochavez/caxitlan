# frozen_string_literal: true

# Template helpers for the exhibition (spec: Exhibition lifecycle) and for
# dates written out in Spanish or English.
class Builders::ExposicionHelpers < SiteBuilder
  MESES = {
    es: %w[enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre],
    en: %w[January February March April May June July August September October November December]
  }.freeze
  MESES_CORTOS = {
    es: %w[ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC],
    en: %w[JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC]
  }.freeze

  def build
    helper :exposicion do
      site.data.exposicion
    end

    # The day the site counts as "today". CAXITLAN_HOY=2027-01-02 forces a
    # state for checking the templates; nothing else reads it.
    helper :hoy do
      ENV["CAXITLAN_HOY"] ? Date.parse(ENV["CAXITLAN_HOY"]) : Date.today
    end

    helper :exposicion_inicio do
      Date.parse(site.data.exposicion["fecha_inicio"].to_s)
    end

    # fecha_fin is a month ("2026-12"); the show counts as open through its last day.
    helper :exposicion_fin do
      year, month = site.data.exposicion["fecha_fin"].to_s.split("-").map(&:to_i)
      Date.new(year, month, -1)
    end

    helper :exposicion_estado do
      today = helpers.hoy
      if today < helpers.exposicion_inicio then :proxima
      elsif today > helpers.exposicion_fin then :cerrada
      else :en_sala
      end
    end

    # "9 de octubre a diciembre de 2026" / "October 9 to December 2026"
    helper :exposicion_fechas do
      inicio = helpers.exposicion_inicio
      fin = helpers.exposicion_fin
      locale = site.locale.to_sym
      meses = MESES.fetch(locale)
      if locale == :es
        "#{inicio.day} de #{meses[inicio.month - 1]} a #{meses[fin.month - 1]} de #{fin.year}"
      else
        "#{meses[inicio.month - 1]} #{inicio.day} to #{meses[fin.month - 1]} #{fin.year}"
      end
    end

    helper :exposicion_mes_fin do
      MESES.fetch(site.locale.to_sym)[helpers.exposicion_fin.month - 1]
    end

    # "9 de octubre" / "October 9"
    helper :fecha_dia_mes do |fecha|
      meses = MESES.fetch(site.locale.to_sym)
      site.locale.to_sym == :es ? "#{fecha.day} de #{meses[fecha.month - 1]}" : "#{meses[fecha.month - 1]} #{fecha.day}"
    end

    # "8 OCT", or "22 SEP – 27 OCT" with an end date
    helper :fecha_corta do |fecha, hasta = nil|
      cortos = MESES_CORTOS.fetch(site.locale.to_sym)
      format_day = ->(d) { "#{d.day} #{cortos[d.month - 1]}" }
      hasta ? "#{format_day.(fecha)} – #{format_day.(hasta)}" : format_day.(fecha)
    end

    # Picks the field for the page's locale: localized(record, "horario") reads
    # horario_es or horario_en.
    helper :localized do |record, field|
      record["#{field}_#{site.locale}"] || record["#{field}_es"]
    end

    helper :fotografias do
      site.data.fotografias
    end
  end
end
