"use client"

import { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { MagnifyingGlass, MapPin, House, Bed, Bathtub, ArrowsOut, CurrencyDollar, Faders, X } from "@phosphor-icons/react"
import { useLanguage } from "@/lib/i18n"
import { useCurrency } from "@/lib/currency-provider"
import { translatePropertyValue } from "@/lib/i18n/property-localization"

interface PropertyFiltersProps {
  onFiltersChange: (filters: any) => void
  isOpen: boolean
  onToggle: () => void
}

export function PropertyFilters({ onFiltersChange, isOpen, onToggle }: PropertyFiltersProps) {
  const { language } = useLanguage()
  const { currency, formatPrice } = useCurrency()
  const copy = language === "en" ? {
    advanced: "Advanced filters",
    active: "Active",
    searchFilters: "Search filters",
    clear: "Clear",
    search: "Search",
    searchPlaceholder: "Name, location, features...",
    location: "Location",
    selectLocation: "Select a location",
    type: "Type",
    propertyType: "Property type",
    surfaceUnit: "Area unit",
    all: "All",
    price: "Price",
    bedrooms: "Bedrooms",
    bathrooms: "Bathrooms",
    any: "Any",
    area: "Area",
    status: "Status",
    amenities: "Amenities",
  } : {
    advanced: "Filtros avanzados",
    active: "Activos",
    searchFilters: "Filtros de búsqueda",
    clear: "Limpiar",
    search: "Búsqueda general",
    searchPlaceholder: "Nombre, ubicación, características...",
    location: "Ubicación",
    selectLocation: "Selecciona ubicación",
    type: "Tipo",
    propertyType: "Tipo de propiedad",
    surfaceUnit: "Unidad de superficie",
    all: "Todas",
    price: "Precio",
    bedrooms: "Recámaras",
    bathrooms: "Baños",
    any: "Cualq.",
    area: "Área",
    status: "Estado",
    amenities: "Amenidades",
  }
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    propertyType: "",
    surfaceUnit: "",
    priceRange: [0, 50000000],
    bedrooms: "",
    bathrooms: "",
    areaRange: [0, 1000],
    amenities: [] as string[],
    status: "",
    infonavit: false
  })

  const propertyTypes = [
    "Casa",
    "Casa en condominio",
    "Residencia",
    "Departamento",
    "Penthouse",
    "Loft",
    "Dúplex",
    "Villa",
    "Quinta",
    "Cabaña",
    "Rancho",
    "Hacienda",
    "Finca",
    "Condominio",
    "Terreno campestre",
    "Históricos",
    "Terreno habitacional",
    "Terreno comercial",
    "Terreno industrial",
    "Terreno agrícola",
    "Terreno mixto",
    "Local comercial",
    "Plaza comercial",
    "Oficina",
    "Consultorio",
    "Edificio comercial",
    "Edificio mixto",
    "Hotel",
    "Hospital",
    "Clínica",
    "Centro médico",
    "Restaurante",
    "Salón de eventos",
    "Nave industrial",
    "Bodega industrial",
    "Bodega comercial",
    "Parque industrial",
    "Patio de maniobras",
    "Complejo habitacional",
    "Centro de negocios",
    "Granja",
    "Motel"
  ]

  const surfaceUnits = [
    "m\u00b2",
    "Hect\u00e1reas"
  ]

  const locations = [
    "Polanco, CDMX",
    "Santa Fe, CDMX",
    "Roma Norte, CDMX",
    "Condesa, CDMX",
    "Las Lomas, CDMX",
    "Interlomas, Estado de México",
    "León, Guanajuato"
  ]

  const amenities = [
    "Alberca",
    "Gimnasio",
    "Área de juegos infantiles",
    "Roof garden",
    "Asadores",
    "Salón de eventos",
    "Coworking",
    "Seguridad / vigilancia",
    "Estacionamiento",
    "Elevadores",
    "Áreas verdes",
    "Pet park",
    "Cancha deportiva",
    "Guardería",
    "Terraza",
    "Acceso controlado",
    "Cámaras de vigilancia",
    "WIFI en áreas comunes",
    "Cafetería"
  ]

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...filters, [key]: value }
    setFilters(newFilters)
    onFiltersChange(newFilters)
  }

  const handleAmenityToggle = (amenity: string) => {
    const newAmenities = filters.amenities.includes(amenity)
      ? filters.amenities.filter(a => a !== amenity)
      : [...filters.amenities, amenity]
    
    handleFilterChange("amenities", newAmenities)
  }

  const clearFilters = () => {
    const clearedFilters = {
      search: "",
      location: "",
      propertyType: "",
      surfaceUnit: "",
      priceRange: [0, 50000000],
      bedrooms: "",
      bathrooms: "",
      areaRange: [0, 1000],
      amenities: [],
      status: "",
      infonavit: false
    }
    setFilters(clearedFilters)
    onFiltersChange(clearedFilters)
  }

  return (
    <>
      {/* Mobile Filter Toggle */}
      <div className="lg:hidden mb-4">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-between px-5 py-3 rounded-2xl text-sm font-semibold text-[#EAE4DD] transition-all"
          style={{ background: 'rgba(234,228,221,0.10)', border: '1px solid rgba(234,228,221,0.18)', backdropFilter: 'blur(16px)' }}
        >
          <span className="flex items-center gap-2">
            <Faders className="h-4 w-4 text-[#A9DCE6]" weight="duotone" />
            {copy.advanced}
          </span>
          {(filters.search || filters.location || filters.propertyType || filters.surfaceUnit || filters.amenities.length > 0) && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--conectia-arcilla)] text-white">{copy.active}</span>
          )}
        </button>
      </div>

      {/* Filter Panel */}
      <div className={`${isOpen ? 'block' : 'hidden'} lg:block`}>
        <div className="rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(160deg, rgba(10, 12, 14, 0.90) 0%, rgba(23, 27, 30, 0.80) 100%)',
            backdropFilter: 'blur(28px) saturate(180%)',
            WebkitBackdropFilter: 'blur(28px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderTopColor: 'rgba(255, 255, 255, 0.20)',
            boxShadow: '0 2px 0 rgba(255, 255, 255, 0.06) inset, 0 20px 60px rgba(0, 0, 0, 0.45)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(234,228,221,0.12)' }}>
            <div className="flex items-center gap-2">
              <Faders className="h-4 w-4 text-[#A9DCE6]" weight="duotone" />
              <span className="text-sm font-semibold text-[#EAE4DD] tracking-wide">{copy.searchFilters}</span>
            </div>
            <button
              onClick={clearFilters}
              className="text-[10px] uppercase tracking-widest text-[#B0ACA6] hover:text-[var(--conectia-arcilla)] transition-colors font-medium"
            >
              {copy.clear}
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Search */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6]">{copy.search}</label>
              <div className="relative">
                <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#B0ACA6]" weight="duotone" />
                <input
                  placeholder={copy.searchPlaceholder}
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-sm text-[#EAE4DD] placeholder-[#B0ACA6]/60 rounded-xl outline-none transition-all"
                  style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                <MapPin className="h-3 w-3" weight="duotone" /> {copy.location}
              </label>
              <Select value={filters.location} onValueChange={(v) => handleFilterChange("location", v)}>
                <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl border-0 outline-none"
                  style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                  <SelectValue placeholder={copy.selectLocation} />
                </SelectTrigger>
                <SelectContent>
                  {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Property Type */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                <House className="h-3 w-3" weight="duotone" /> {copy.type}
              </label>
              <Select value={filters.propertyType} onValueChange={(v) => handleFilterChange("propertyType", v)}>
                <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl"
                  style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                  <SelectValue placeholder={copy.propertyType} />
                </SelectTrigger>
                <SelectContent>
                  {propertyTypes.map(t => <SelectItem key={t} value={t}>{translatePropertyValue(t, language)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Surface Unit */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                <ArrowsOut className="h-3 w-3" weight="duotone" /> {copy.surfaceUnit}
              </label>
              <Select value={filters.surfaceUnit} onValueChange={(v) => handleFilterChange("surfaceUnit", v)}>
                <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl"
                  style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                  <SelectValue placeholder={copy.all} />
                </SelectTrigger>
                <SelectContent>
                  {surfaceUnits.map(u => <SelectItem key={u} value={u}>{translatePropertyValue(u, language)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Price Range */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                <CurrencyDollar className="h-3 w-3" weight="duotone" /> {copy.price} ({currency})
              </label>
              <Slider value={filters.priceRange} onValueChange={(v) => handleFilterChange("priceRange", v)}
                max={50000000} min={0} step={500000} className="w-full" />
              <div className="flex justify-between text-xs text-[#B0ACA6]">
                <span>{formatPrice(filters.priceRange[0])}</span>
                <span>{formatPrice(filters.priceRange[1])}</span>
              </div>
            </div>

            {/* Beds & Baths */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                  <Bed className="h-3 w-3" weight="duotone" /> {copy.bedrooms}
                </label>
                <Select value={filters.bedrooms} onValueChange={(v) => handleFilterChange("bedrooms", v)}>
                  <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl"
                    style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                    <SelectValue placeholder={copy.any} />
                  </SelectTrigger>
                  <SelectContent>
                    {['1','2','3','4','5'].map(n => <SelectItem key={n} value={n}>{n}+</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                  <Bathtub className="h-3 w-3" weight="duotone" /> {copy.bathrooms}
                </label>
                <Select value={filters.bathrooms} onValueChange={(v) => handleFilterChange("bathrooms", v)}>
                  <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl"
                    style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                    <SelectValue placeholder={copy.any} />
                  </SelectTrigger>
                  <SelectContent>
                    {['1','2','3','4','5'].map(n => <SelectItem key={n} value={n}>{n}+</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Area */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] flex items-center gap-1">
                <ArrowsOut className="h-3 w-3" weight="duotone" /> {filters.surfaceUnit ? translatePropertyValue(filters.surfaceUnit, language) : `${copy.area} (m²)`}
              </label>
              <Slider value={filters.areaRange} onValueChange={(v) => handleFilterChange("areaRange", v)}
                max={1000} min={0} step={50} className="w-full" />
              <div className="flex justify-between text-xs text-[#B0ACA6]">
                <span>{filters.areaRange[0]} {filters.surfaceUnit || 'm²'}</span>
                <span>{filters.areaRange[1]} {filters.surfaceUnit || 'm²'}</span>
              </div>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6]">{copy.status}</label>
              <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                <SelectTrigger className="text-sm text-[#EAE4DD] rounded-xl"
                  style={{ background: 'rgba(234,228,221,0.08)', border: '1px solid rgba(234,228,221,0.15)' }}>
                  <SelectValue placeholder={copy.all} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Disponible">{translatePropertyValue('Disponible', language)}</SelectItem>
                  <SelectItem value="Exclusiva">{translatePropertyValue('Exclusiva', language)}</SelectItem>
                  <SelectItem value="Reservada">{translatePropertyValue('Reservada', language)}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Infonavit */}
            <div className="flex items-center gap-2 py-1">
              <Checkbox
                id="filtro-infonavit"
                checked={filters.infonavit}
                onCheckedChange={(v) => handleFilterChange("infonavit", v === true)}
                className="border-[#B0ACA6]/40 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
              />
              <label htmlFor="filtro-infonavit" className="text-xs font-semibold text-[#EAE4DD] cursor-pointer">
                {language === 'es' ? 'Acepta crédito Infonavit' : 'Accepts Infonavit credit'}
              </label>
            </div>

            {/* Amenities */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6]">{copy.amenities}</label>
              <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-1 scrollbar-thin">
                {amenities.map((amenity) => (
                  <div key={amenity} className="flex items-center gap-2 py-1">
                    <Checkbox
                      id={amenity}
                      checked={filters.amenities.includes(amenity)}
                      onCheckedChange={() => handleAmenityToggle(amenity)}
                      className="border-[#B0ACA6]/40 data-[state=checked]:bg-[var(--conectia-arcilla)] data-[state=checked]:border-[var(--conectia-arcilla)]"
                    />
                    <label htmlFor={amenity} className="text-xs text-[#B0ACA6] hover:text-[#EAE4DD] cursor-pointer transition-colors">{translatePropertyValue(amenity, language)}</label>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Filters */}
            {(filters.search || filters.location || filters.propertyType || filters.surfaceUnit || filters.infonavit || filters.amenities.length > 0) && (
              <div className="pt-3" style={{ borderTop: '1px solid rgba(234,228,221,0.12)' }}>
                <p className="text-[10px] uppercase tracking-widest font-semibold text-[#A9DCE6] mb-2">{copy.active}</p>
                <div className="flex flex-wrap gap-1.5">
                  {filters.search && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-[#EAE4DD]"
                      style={{ background: 'rgba(199,143,123,0.20)', border: '1px solid rgba(199,143,123,0.35)' }}>
                      {filters.search}
                      <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => handleFilterChange("search", "")} />
                    </span>
                  )}
                  {filters.location && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-[#EAE4DD]"
                      style={{ background: 'rgba(199,143,123,0.20)', border: '1px solid rgba(199,143,123,0.35)' }}>
                      {filters.location}
                      <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => handleFilterChange("location", "")} />
                    </span>
                  )}
                  {filters.propertyType && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-[#EAE4DD]"
                      style={{ background: 'rgba(199,143,123,0.20)', border: '1px solid rgba(199,143,123,0.35)' }}>
                      {translatePropertyValue(filters.propertyType, language)}
                      <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => handleFilterChange("propertyType", "")} />
                    </span>
                  )}
                  {filters.surfaceUnit && (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-[#EAE4DD]"
                      style={{ background: 'rgba(199,143,123,0.20)', border: '1px solid rgba(199,143,123,0.35)' }}>
                      {translatePropertyValue(filters.surfaceUnit, language)}
                      <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => handleFilterChange("surfaceUnit", "")} />
                    </span>
                  )}
                  {filters.amenities.map((amenity) => (
                    <span key={amenity} className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium text-[#EAE4DD]"
                      style={{ background: 'rgba(199,143,123,0.20)', border: '1px solid rgba(199,143,123,0.35)' }}>
                      {translatePropertyValue(amenity, language)}
                      <X className="h-2.5 w-2.5 cursor-pointer" onClick={() => handleAmenityToggle(amenity)} />
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
