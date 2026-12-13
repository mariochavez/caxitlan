# frozen_string_literal: true

# Template helpers for the exhibition (spec: Exhibition lifecycle). Dates are
# written out by the Fechas module (plugins/fechas.rb).
class Builders::ExposicionHelpers < SiteBuilder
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
      Fechas.inicio(site.data.exposicion)
    end

    # The show counts as open through the last day of its fecha_fin month.
    helper :exposicion_fin do
      Fechas.fin(site.data.exposicion)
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
      Fechas.rango(site.data.exposicion, site.locale)
    end

    helper :exposicion_mes_fin do
      Fechas.mes(helpers.exposicion_fin, site.locale)
    end

    helper :fecha_dia_mes do |fecha|
      Fechas.dia_mes(fecha, site.locale)
    end

    helper :fecha_corta do |fecha, hasta = nil|
      Fechas.corta(fecha, site.locale, hasta)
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
