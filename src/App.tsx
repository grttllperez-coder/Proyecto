import { anchors } from "./mapAnchors";
import { enviarSolicitud } from "./lib/solicitudes";
import { supabase } from "./lib/supabase";
import {
  cargarAdministracion,
  agregarRegistro,
  actualizarRegistro,
  ocultarRegistro,
  eliminarRegistro,
  actualizarSolicitud,
  type TablaAdmin,
  type RegistroAdmin,
} from "./lib/administracion";
import { useState, useMemo, useEffect } from "react";
import { stores, promotions, localSpaces, restaurants, services, cargarCatalogo, guardarDemo } from "./lib/catalogo";
import {
  categoryLabels,
  categoryColors,
  categoryIcons,
  type Store,
  type Promotion,
  type LocalSpace,
  type Restaurant,
  type ServiceItem,
  type Category,
} from "./data";

// ─── Types ────────────────────────────────────────────────────────────────────
type Page =
  | "home"
  | "stores"
  | "store-detail"
  | "map"
  | "promotions"
  | "promotion-detail"
  | "locales"
  | "local-detail"
  | "restaurants"
  | "services"
  | "directory"
  | "contact"
  | "login"
  | "profile"
  | "admin";

// ─── Shared UI ────────────────────────────────────────────────────────────────

function BrandLogo({name}: {name:string}) {
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const [failed,setFailed] = useState(false);
  useEffect(()=>setFailed(false),[slug]);
  return <span className="brand-logo">{!failed && <img src={`${import.meta.env.BASE_URL}images/logos/${slug}.webp`} alt={name} loading="lazy" onError={()=>setFailed(true)}/>} {failed && <span className="brand-wordmark">{name}</span>}</span>;
}

function Badge({
  category,
  small,
}: {
  category: Category;
  small?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${small ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1"}`}
      style={{
        backgroundColor: categoryColors[category] + "18",
        color: categoryColors[category],
      }}
    >
      <span>{categoryIcons[category]}</span>
      {categoryLabels[category]}
    </span>
  );
}

function DiscountBadge({ text }: { text: string }) {
  return (
    <span className="bg-[#62477E] text-[#FDF8FF] text-xs font-bold px-2 py-1 rounded-full">
      {text}
    </span>
  );
}

function StatusBadge({ status }: { status: LocalSpace["status"] }) {
  const map = {
    disponible: { label: "Disponible", cls: "bg-green-100 text-[#8DD0AA]" },
    "en-negociacion": { label: "En Negociación", cls: "bg-yellow-100 text-yellow-700" },
    ocupado: { label: "Ocupado", cls: "bg-red-100 text-red-600" },
  };
  const s = map[status];
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${s.cls}`}>
      {s.label}
    </span>
  );
}

function SectionTitle({
  title,
  subtitle,
  action,
  onAction,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-end justify-between mb-8">
      <div>
        <h2
          className="font-display text-3xl md:text-4xl text-[#302638] mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {title}
        </h2>
        {subtitle && <p className="text-[#62586B] text-base">{subtitle}</p>}
      </div>
      {action && onAction && (
        <button
          onClick={onAction}
          className="text-[#62477E] font-semibold text-sm hover:underline flex items-center gap-1 shrink-0"
        >
          {action} →
        </button>
      )}
    </div>
  );
}

function SearchBar({
  value,
  onChange,
  placeholder = "¿Qué estás buscando?",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <svg
        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#62586B]"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#E4DDE6] bg-[#FFFFFF] text-[#302638] placeholder-[#6B6A67] focus:outline-none focus:border-[#62477E] focus:ring-2 focus:ring-[#62477E]/10 transition-all text-sm"
      />
    </div>
  );
}

function ImageWithFallback({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <img
      src={src.startsWith("images/") ? `${import.meta.env.BASE_URL}${src}` : src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={(e) => {
        const img = e.currentTarget;
        if (img.dataset.fallback) return;
        img.dataset.fallback = "true";
        const fichas: Record<string,string> = {"Zara": "zara", "H&M": "hm", "Nike": "nike", "Samsung Store": "samsung", "Liverpool": "liverpool", "Cinépolis": "cinepolis", "MAC Cosmetics": "mac", "Sears": "sears", "Pull&Bear": "pullbear", "Walmart Supercenter": "walmart", "30% en toda la colección de temporada": "p1", "2x1 en calzado selecto": "p2", "Galaxy S25 + audífonos de regalo": "p3", "Martes de cine 2x1": "p4", "40% en colección verano H&M": "p5", "18 meses sin intereses en Liverpool": "p6", "Kit de regalo en MAC Cosmetics": "p7", "Descuento especial tarjeta Walmart": "p8", "A-05": "l1", "B-07": "l2", "C-03": "l3", "D-02": "l4", "E-03": "l5", "F-02": "l6", "Vips": "r1", "McDonald's": "r2", "Sushi Roll": "r3", "KFC": "r4", "Domino's Pizza": "r5", "El Portón": "r6", "BBVA Bancomer": "s1", "Farmacias del Ahorro": "s2", "Telcel Centro de Atención": "s3", "Kumon Centro de Aprendizaje": "s4", "Óptica Devlyn": "s5", "Estacionamiento Parque Tezontle": "s6", "Salón Élite – Estética": "s7", "Coppel": "s8"};
        img.src = `${import.meta.env.BASE_URL}images/${fichas[alt] ? `fichas/${fichas[alt]}.svg` : "catalogo.svg"}`;
      }}
    />
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function Header({
  currentPage,
  navigate,
  isLoggedIn,
}: {
  currentPage: Page;
  navigate: (p: Page) => void;
  isLoggedIn: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; page: Page }[] = [
    { label: "Inicio", page: "home" },
    { label: "Tiendas", page: "stores" },
    { label: "Restaurantes", page: "restaurants" },
    { label: "Servicios", page: "services" },
    { label: "Promociones", page: "promotions" },
    { label: "Locales", page: "locales" },
    { label: "Mapa", page: "map" },
    { label: "Directorio", page: "directory" },
    { label: "Contacto", page: "contact" },
  ];

  const go = (p: Page) => {
    navigate(p);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E4DDE6] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        <button
          onClick={() => go("home")}
          className="flex items-center gap-2.5 shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-[#62477E] flex items-center justify-center shadow-sm">
            <span className="text-[#FDF8FF] text-base font-bold">PT</span>
          </div>
          <div className="leading-tight hidden sm:block">
            <div
              className="text-[#4B3568] font-bold text-sm"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Parque Tezontle
            </div>
            <div className="text-[#745E8D] text-[10px] tracking-wide uppercase">
              Iztapalapa · CDMX
            </div>
          </div>
        </button>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.page}
              onClick={() => go(item.page)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                currentPage === item.page
                  ? "bg-[#62477E]/15 text-[#6F4B9E]"
                  : "text-[#4B3568] hover:bg-[#F1EBF5]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          <button
            onClick={() => go("locales")}
            className="bg-[#62477E] text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-[#49335F] transition-colors"
          >
            Rentar Local
          </button>
          <button
            onClick={() => go(isLoggedIn ? "profile" : "login")}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-[#4B3568] border border-[#E4DDE6] hover:bg-[#F1EBF5] transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-[#62477E] text-white grid place-items-center text-xs font-bold">
              {isLoggedIn ? "U" : "→"}
            </span>
            {isLoggedIn ? "Mi perfil" : "Iniciar sesión"}
          </button>
        </div>

        <button
          className="lg:hidden p-2 text-[#4B3568]"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? (
              <path d="M18 6 6 18M6 6l12 12" />
            ) : (
              <>
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#FFFFFF] border-t border-[#E4DDE6] p-4 animate-fade-in">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.page}
                onClick={() => go(item.page)}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-colors ${
                  currentPage === item.page
                    ? "bg-[#62477E]/15 text-[#6F4B9E]"
                    : "text-[#4B3568] hover:bg-[#F1EBF5]"
                }`}
              >
                {item.label}
           </button>
            ))}
          </div>
          <button
            onClick={() => go("locales")}
            className="mt-3 w-full bg-[#62477E] text-white text-sm font-semibold px-4 py-3 rounded-xl"
          >
            Rentar un Local
          </button>
          <button
            onClick={() => go(isLoggedIn ? "profile" : "login")}
            className="mt-2 w-full border border-[#E4DDE6] bg-white text-[#62477E] text-sm font-semibold px-4 py-3 rounded-xl"
          >
            {isLoggedIn ? "Mi perfil" : "Iniciar sesión"}
          </button>
        </div>
      )}
    </header>
  );
}

// ─── Home Page ────────────────────────────────────────────────────────────────

function HomePage({
  navigate,
  onSelectStore,
  onSelectPromotion,
}: {
  navigate: (p: Page) => void;
  onSelectStore: (id: string) => void;
  onSelectPromotion: (id: string) => void;
}) {
  const [search, setSearch] = useState("");

  const categories: { id: Category; label: string; icon: string; bg: string }[] = [
    { id: "moda", label: "Moda", icon: "👗", bg: "#2D2520" },
    { id: "restaurantes", label: "Restaurantes", icon: "🍽️", bg: "#30261F" },
    { id: "tecnologia", label: "Tecnología", icon: "💻", bg: "#202A33" },
    { id: "entretenimiento", label: "Entretenimiento", icon: "🎬", bg: "#292432" },
    { id: "belleza", label: "Belleza", icon: "💄", bg: "#FFEAF3" },
    { id: "servicios", label: "Servicios", icon: "🏦", bg: "#EBFFF5" },
    { id: "hogar", label: "Hogar", icon: "🏠", bg: "#FFF5E8" },
    { id: "supermercado", label: "Supermercado", icon: "🛒", bg: "#EDFAE8" },
  ];

  const handleSearch = () => {
    if (search.trim()) navigate("stores");
  };

  const preferred = [ ["LIVERPOOL", "Planta Baja"], ["ZARA", "Primer Nivel"], ["NIKE", "Primer Nivel"], ["H&M", "Planta Baja"] ];
  const candidates = [...preferred.flatMap(([name, floor]) => stores.filter(s => s.name === name && s.floor === floor)), ...stores.filter(s => s.featured), ...stores];
  const featuredStores = candidates.filter((s, i) => candidates.findIndex(t => t.name.toLowerCase() === s.name.toLowerCase()) === i).slice(0, 4);
  const featuredPromos = promotions.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative h-[85vh] min-h-[560px] overflow-hidden">
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1781910239473-457e11ef44de?w=1600&h=900&fit=crop&auto=format"
          alt="Interior comercial ilustrativo"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#302638]/80 via-[#302638]/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#302638]/60 via-transparent to-transparent" />

        <div className="relative h-full max-w-7xl mx-auto px-4 flex flex-col justify-center">
          <div className="max-w-2xl animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-[#FFFFFF]/15 backdrop-blur-sm border border-[#E4DDE6]/20 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-[#D8BD89] animate-pulse" />
              <span className="text-[#FDF8FF]/90 text-sm font-medium">
                Abierto hoy · 10:00 – 21:00
              </span>
            </div>
            <h1
              className="text-5xl md:text-7xl text-[#FDF8FF] leading-tight mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Descubre
              <br />
              <span className="text-[#D8BD89]">Parque Tezontle</span>
            </h1>
            <p className="text-[#FDF8FF]/80 text-lg md:text-xl mb-8 max-w-lg leading-relaxed">
              Explora tiendas, restaurantes, servicios y oportunidades comerciales en un solo lugar.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate("stores")}
                className="bg-[#62477E] hover:bg-[#49335F] text-[#FDF8FF] font-semibold px-7 py-3.5 rounded-xl transition-colors shadow-lg"
              >
                Explorar Tiendas
              </button>
              <button
                onClick={() => navigate("promotions")}
                className="bg-[#FFFFFF]/15 backdrop-blur-sm hover:bg-[#FFFFFF]/25 text-[#FDF8FF] font-semibold px-7 py-3.5 rounded-xl border border-[#E4DDE6]/30 transition-colors"
              >
                Ver Promociones
              </button>
            </div>
          </div>
        </div>

        <div className="absolute bottom-8 right-8 hidden md:flex flex-col items-center gap-2 text-[#FDF8FF]/60">
          <span className="text-xs uppercase tracking-widest">Scroll</span>
          <div className="w-px h-12 bg-[#FFFFFF]/30" />
        </div>
      </section>

      {/* Searchbar */}
      <section className="bg-[#FFFFFF] py-6 shadow-sm sticky top-16 z-40 border-b border-[#E4DDE6]">
        <div className="max-w-3xl mx-auto px-4">
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#62586B]"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="¿Qué estás buscando? Busca tiendas, restaurantes, servicios..."
              className="w-full pl-12 pr-32 py-4 rounded-2xl border-2 border-[#E4DDE6] bg-[#FFFFFF] text-[#302638] placeholder-[#6B6A67] focus:outline-none focus:border-[#62477E] transition-colors text-sm"
            />
            <button
              onClick={handleSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#62477E] text-[#FDF8FF] px-5 py-2 rounded-xl text-sm font-semibold hover:bg-[#49335F] transition-colors"
            >
              Buscar
            </button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <SectionTitle title="Categorías" subtitle="Encuentra lo que necesitas por categoría" />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => navigate("stores")}
              className="group flex flex-col items-center gap-3 p-5 rounded-2xl border border-[#E4DDE6] hover:border-[#62477E]/30 hover:shadow-md transition-all bg-[#FFFFFF]"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform"
                style={{ backgroundColor: cat.bg }}
              >
                {cat.icon}
              </div>
              <span className="text-xs font-semibold text-[#4B3568] text-center">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured stores */}
      <section className="bg-[#F1EBF5] py-16">
        <div className="max-w-7xl mx-auto px-4">
          <SectionTitle
            title="Tiendas Destacadas"
            subtitle="Las tiendas más populares de Parque Tezontle"
            action="Ver todas"
            onAction={() => navigate("stores")}
          />
          <div className="brand-grid featured-brands">
            {featuredStores.map(store=><button key={store.id} className="brand-tile" onClick={()=>onSelectStore(store.id)}><span className="catalog-photo"><ImageWithFallback src={store.image} alt={`Imagen ilustrativa: ${store.name}`} className="catalog-photo-img"/></span><span className="brand-meta"><strong>{store.name}</strong><small>{store.floor}</small></span></button>)}
          </div>
        </div>
      </section>

      {/* Promotions preview */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <SectionTitle
          title="Promociones"
         subtitle="Descubre nuestras promociones y descuentos"
          action="Ver todas"
          onAction={() => navigate("promotions")}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredPromos.map((promo) => (
            <button
              key={promo.id}
              onClick={() => onSelectPromotion(promo.id)}
              className="text-left bg-[#FFFFFF] rounded-2xl overflow-hidden border border-[#E4DDE6] hover-lift"
            >
              <div className="relative h-44 bg-[#EDE7F3] overflow-hidden">
                <ImageWithFallback
                  src={promo.image}
                  alt={promo.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <DiscountBadge text={promo.discount} />
                </div>
              </div>
              <div className="p-4">
                <p className="text-[#62586B] text-xs mb-1">{promo.storeName}</p>
                <h3 className="font-bold text-[#302638] text-sm line-clamp-2 mb-2">
                  {promo.title}
                </h3>
                <p className="text-[#62586B] text-xs">Vigente hasta: {promo.validUntil}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="bg-[#302638] py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "200+", label: "Tiendas y Locales" },
              { value: "8", label: "Categorías" },
              { value: "2,000+", label: "Lugares de Estacionamiento" },
              { value: "10M+", label: "Visitantes al Año" },
            ].map((s) => (
              <div key={s.label}>
                <div
                  className="text-4xl md:text-5xl text-[#D8BD89] font-bold mb-2"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {s.value}
                </div>
                <div className="text-[#FDF8FF]/60 text-sm">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Available spaces CTA */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-gradient-to-br from-[#62477E] to-[#49335F] rounded-3xl p-10 md:p-14 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <h2
              className="text-3xl md:text-4xl text-[#FDF8FF] mb-3"
              style={{ fontFamily: "var(--font-display)" }}
            >
              ¿Buscas abrir tu negocio?
            </h2>
            <p className="text-[#FDF8FF]/80 text-lg max-w-lg">
              Tenemos locales disponibles de distintos tamaños en ubicaciones estratégicas. Haz crecer tu marca en Parque Tezontle.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              onClick={() => navigate("locales")}
              className="bg-[#FFFFFF] text-[#62477E] font-bold px-7 py-3.5 rounded-xl hover:bg-[#F1EBF5] transition-colors"
            >
              Ver Locales
            </button>
            <button
              onClick={() => navigate("contact")}
              className="border-2 border-[#E4DDE6]/40 text-[#FDF8FF] font-semibold px-7 py-3.5 rounded-xl hover:bg-[#FFFFFF]/10 transition-colors"
            >
              Contactar
            </button>
          </div>
        </div>
      </section>

      {/* Location & Hours */}
      <section className="bg-[#F1EBF5] py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div>
              <h2
                className="text-3xl md:text-4xl text-[#302638] mb-6"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Cómo llegar
              </h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl mt-0.5">📍</span>
                  <div>
                    <p className="font-semibold text-[#302638]">Dirección</p>
                    <p className="text-[#62586B] text-sm">
                      Calz. de la Viga s/n esq. Av. Javier Rojo Gómez,<br />
                      Col. Agrícola Pantitlán, Iztapalapa, CDMX C.P. 08100
                    </p>
                    <p className="text-[#62586B] text-xs mt-1 italic">*Datos de demostración</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-xl mt-0.5">🕐</span>
                  <div>
                    <p className="font-semibold text-[#302638]">Horarios</p>
                    <p className="text-[#62586B] text-sm">Lunes a Domingo: 10:00 – 21:00</p>
                    <p className="text-[#62586B] text-sm">Walmart: 07:00 – 22:00</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-xl mt-0.5">🚇</span>
                  <div>
                    <p className="font-semibold text-[#302638]">Transporte</p>
                    <p className="text-[#62586B] text-sm">Metro Iztapalapa (Línea 8)</p>
                    <p className="text-[#62586B] text-sm">Trolebús, Microbús y estacionamiento propio</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-xl mt-0.5">📞</span>
                  <div>
                    <p className="font-semibold text-[#302638]">Contacto General</p>
                    <p className="text-[#62586B] text-sm">55 5600 0000 · info@parquetezontle.mx</p>
                    <p className="text-[#62586B] text-xs mt-1 italic">*Datos de demostración</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-[#EDE7F3] rounded-2xl overflow-hidden h-72 relative">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1777229567995-40d60f843d02?w=800&h=500&fit=crop&auto=format"
                alt="Parque Tezontle"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-[#302638]/20" />
              <div className="absolute bottom-4 left-4 bg-[#FFFFFF] rounded-xl px-4 py-3 shadow-lg">
                <p className="text-xs text-[#62586B]">Centro Comercial</p>
                <p className="font-bold text-[#302638]">Parque Tezontle</p>
                <p className="text-xs text-[#62477E]">Iztapalapa, CDMX</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#302638] text-[#FDF8FF]/60 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-[#62477E] rounded-lg flex items-center justify-center">
                  <span className="text-[#FDF8FF] text-xs font-bold">PT</span>
                </div>
                <span className="text-[#FDF8FF] font-bold text-sm">Parque Tezontle</span>
              </div>
              <p className="text-xs leading-relaxed">
                El centro comercial más completo de Iztapalapa, CDMX.
              </p>
            </div>
            {[
              {
                title: "Visitantes",
                links: ["Tiendas", "Restaurantes", "Entretenimiento", "Promociones"],
              },
              {
                title: "Comerciantes",
                links: ["Locales Disponibles", "Solicitar Información", "Directorio", "Contacto"],
              },
              {
                title: "Información",
                links: ["Horarios", "Cómo Llegar", "Estacionamiento", "Mapa del Mall"],
              },
            ].map((col) => (
              <div key={col.title}>
                <p className="text-[#FDF8FF] font-semibold text-sm mb-3">{col.title}</p>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="text-xs hover:text-[#FDF8FF] transition-colors">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E4DDE6]/10 pt-6 flex flex-col sm:flex-row justify-between gap-2 text-xs">
            <p>© 2026 Parque Tezontle · Todos los derechos reservados</p>
            <p className="text-[#FDF8FF]/40">Datos de demostración — Prototipo web</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ─── Stores Page ──────────────────────────────────────────────────────────────

function StoresPage({
  onSelectStore,
  initialSearch = "",
}: {
  onSelectStore: (id: string) => void;
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [cat, setCat] = useState<Category | "all">("all");
  const [floor, setFloor] = useState<"all" | Store["floor"]>("all");
  const [sort, setSort] = useState<"name" | "category">("name");

  const filtered = useMemo(() => {
    return stores
      .filter((s) => {
        const matchSearch =
          !search ||
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.description.toLowerCase().includes(search.toLowerCase()) ||
          s.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
        const matchCat = cat === "all" || s.category === cat;
        const matchFloor = floor === "all" || s.floor === floor;
        return matchSearch && matchCat && matchFloor;
      })
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name)
          : a.category.localeCompare(b.category)
      );
  }, [search, cat, floor, sort]);

  const allCategories: Category[] = [
    "moda", "restaurantes", "tecnologia", "entretenimiento", "belleza", "servicios", "hogar", "supermercado",
  ];

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#FFFFFF] border-b border-[#E4DDE6]">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h1
            className="text-4xl text-[#302638] mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Tiendas
          </h1>
          <p className="text-[#62586B]">Explora todas las tiendas de Parque Tezontle</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-5 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={setSearch} placeholder="Buscar tienda..." />
            </div>
            <select
              value={floor}
              onChange={(e) => setFloor(e.target.value as typeof floor)}
              className="px-4 py-3.5 rounded-2xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E] min-w-[160px]"
            >
              <option value="all">Todos los niveles</option>
              <option value="Planta Baja">Planta Baja</option>
              <option value="Sótano 1">Sótano 1</option><option value="Primer Nivel">Primer Nivel</option><option value="Segundo Nivel">Segundo Nivel</option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="px-4 py-3.5 rounded-2xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E] min-w-[160px]"
            >
              <option value="name">Ordenar: A–Z</option>
              <option value="category">Ordenar: Categoría</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => setCat("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                cat === "all"
                  ? "bg-[#62477E] text-[#FDF8FF] border-[#62477E]"
                  : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6] hover:border-[#62477E]/50"
              }`}
            >
              Todas
            </button>
            {allCategories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  cat === c
                    ? "text-[#FDF8FF] border-transparent"

  : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6] hover:border-opacity-50"
                }`}
                style={
                  cat === c
                    ? { backgroundColor: categoryColors[c], borderColor: categoryColors[c] }
                    : {}
                }
              >
                {categoryIcons[c]} {categoryLabels[c]}
              </button>
            ))}
          </div>
        </div>

        <p className="text-[#62586B] text-sm mb-6">{filtered.length} tiendas encontradas</p>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-[#62586B] text-lg">No encontramos tiendas con ese criterio</p>
            <button
              onClick={() => { setSearch(""); setCat("all"); setFloor("all"); }}
              className="mt-4 text-[#62477E] font-medium hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="brand-grid">{filtered.map(store=><button key={store.id} className="brand-tile" onClick={()=>onSelectStore(store.id)}><span className="catalog-photo"><ImageWithFallback src={store.image} alt={`Imagen ilustrativa: ${store.name}`} className="catalog-photo-img"/></span><span className="brand-meta"><strong>{store.name}</strong><small>{categoryLabels[store.category]} · {store.floor}</small></span></button>)}</div>
        )}
      </div>
    </div>
  );
}

// ─── Store Detail ─────────────────────────────────────────────────────────────

function StoreDetailPage({
  store,
  onBack,
  navigateToMap,
  onSelectPromotion,
}: {
  store: Store;
  onBack: () => void;
  navigateToMap: () => void;
  onSelectPromotion: (id: string) => void;
}) {
  const [activeImage, setActiveImage] = useState(0);
  const allImages = [store.image, ...store.gallery];
  const storePromos = promotions.filter((p) => p.storeId === store.id);

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-[#62586B] hover:text-[#302638] mb-6 transition-colors"
        >
          ← Regresar
        </button>

        <div className="grid lg:grid-cols-2 gap-10">
          <div>
            <div className="rounded-2xl overflow-hidden bg-[#EDE7F3] h-80 mb-3">
              <ImageWithFallback
                src={allImages[activeImage]}
                alt={store.name}
                className="w-full h-full object-cover"
              />
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      i === activeImage ? "border-[#62477E]" : "border-transparent"
                    }`}
                  >
                    <ImageWithFallback
                      src={img}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <Badge category={store.category} />
            <h1
              className="text-4xl text-[#302638] mt-3 mb-4"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {store.name}
            </h1>
            <p className="text-[#62586B] text-base leading-relaxed mb-6">{store.description}</p>

            <div className="space-y-4 bg-[#FFFFFF] rounded-2xl p-5 border border-[#E4DDE6]">
              {[
                { icon: "📍", label: "Ubicación", value: `${store.local} · ${store.floor}` },
                { icon: "🕐", label: "Horario", value: store.hours },
                { icon: "📞", label: "Teléfono", value: store.phone },
                ...(store.website
                  ? [{ icon: "🌐", label: "Web", value: store.website }]
                  : []),
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-3">
                  <span className="text-lg">{item.icon}</span>
                  <div>
                    <p className="text-xs text-[#62586B] font-medium">{item.label}</p>
                    <p className="text-sm text-[#302638]">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {store.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-[#F1EBF5] text-[#A79A88] px-3 py-1 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={navigateToMap}
                className="flex-1 bg-[#62477E] text-[#FDF8FF] font-semibold py-3.5 rounded-xl hover:bg-[#49335F] transition-colors"
              >
                Ver en el Mapa
              </button>
              <a
                href={`tel:${store.phone}`}
                className="flex-1 border-2 border-[#62477E] text-[#62477E] font-semibold py-3.5 rounded-xl text-center hover:bg-[#62477E]/5 transition-colors"
              >
                Llamar
              </a>
            </div>
          </div>
        </div>

        {storePromos.length > 0 && (
          <div className="mt-14">
            <SectionTitle title="Promociones de esta Tienda" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {storePromos.map((promo) => (
                <button
                  key={promo.id}
                  onClick={() => onSelectPromotion(promo.id)}
                  className="text-left bg-[#FFFFFF] rounded-2xl overflow-hidden border border-[#E4DDE6] hover-lift"
                >
                  <div className="relative h-36 bg-[#EDE7F3] overflow-hidden">
                    <ImageWithFallback src={promo.image} alt={promo.title} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2">
                      <DiscountBadge text={promo.discount} />
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-[#302638] text-sm mb-1">{promo.title}</h3>
                    <p className="text-[#62586B] text-xs">Hasta: {promo.validUntil}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Promotions Page ──────────────────────────────────────────────────────────

function PromotionsPage({
  onSelectPromotion,
}: {
  onSelectPromotion: (id: string) => void;
}) {
  const [cat, setCat] = useState<Category | "all">("all");
  const [storeFilter, setStoreFilter] = useState("all");

  const storeNames = [...new Set(promotions.map((p) => p.storeName))];
  const allCategories: Category[] = [
    "moda", "tecnologia", "entretenimiento", "belleza", "supermercado",
  ];

  const filtered = promotions.filter((p) => {
    const matchCat = cat === "all" || p.category === cat;
    const matchStore = storeFilter === "all" || p.storeName === storeFilter;
    return matchCat && matchStore;
  });

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#FFFFFF] border-b border-[#E4DDE6]">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h1
            className="text-4xl text-[#302638] mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Promociones
          </h1>
          <p className="text-[#62586B]">Promociones de demostración e imágenes ilustrativas; no son ofertas vigentes.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-5 mb-8 flex flex-wrap gap-4">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as typeof cat)}
            className="px-4 py-3 rounded-xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E]"
          >
            <option value="all">Todas las categorías</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {categoryLabels[c]}
              </option>
            ))}
          </select>
          <select
            value={storeFilter}
            onChange={(e) => setStoreFilter(e.target.value)}
            className="px-4 py-3 rounded-xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E]"
          >
            <option value="all">Todas las tiendas</option>
            {storeNames.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((promo) => (
            <button
              key={promo.id}
              onClick={() => onSelectPromotion(promo.id)}
              className="text-left bg-[#FFFFFF] rounded-2xl overflow-hidden border border-[#E4DDE6] hover-lift group"
            >
              <div className="relative h-52 bg-[#EDE7F3] overflow-hidden">
                <ImageWithFallback
                  src={promo.image}
                  alt={promo.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#302638]/50 to-transparent" />
                <div className="absolute top-3 left-3">
                  <DiscountBadge text={promo.discount} />
                </div>
                <div className="absolute bottom-3 left-3">
                  <Badge category={promo.category} small />
                </div>
              </div>
              <div className="p-4">
                <p className="text-[#62586B] text-xs font-medium mb-1">{promo.storeName}</p>
                <h3 className="font-bold text-[#302638] text-sm mb-2 line-clamp-2">{promo.title}</h3>
                <p className="text-[#62586B] text-xs mb-3 line-clamp-2">{promo.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#62477E] font-medium">
                    {promo.id.startsWith("demo-") ? "No canjeable · Demo" : `Vigente: ${promo.validUntil}`}
                  </span>
                  <span className="text-xs text-[#62586B] hover:text-[#62477E]">Ver →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Promotion Detail ─────────────────────────────────────────────────────────

function PromotionDetailPage({
  promo,
  onBack,
  onSelectStore,
}: {
  promo: Promotion;
  onBack: () => void;
  onSelectStore: (id: string) => void;
}) {
  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={onBack} className="flex items-center gap-2 text-[#62586B] hover:text-[#302638] mb-6">
          ← Regresar a Promociones
        </button>
        <div className="bg-[#FFFFFF] rounded-3xl overflow-hidden border border-[#E4DDE6]">
          <div className="relative h-72 bg-[#EDE7F3]">
            <ImageWithFallback src={promo.image} alt={promo.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#302638]/60 to-transparent" />
            <div className="absolute top-5 left-5">
              <DiscountBadge text={promo.discount} />
            </div>
          </div>
          <div className="p-8">
            <Badge category={promo.category} />
            <h1
              className="text-3xl text-[#302638] mt-3 mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {promo.title}
            </h1>
            <p className="text-[#62586B] text-base leading-relaxed mb-6">{promo.description}</p>
            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div className="bg-[#F1EBF5] rounded-xl p-4">
                <p className="text-xs text-[#62586B] mb-1">Tienda</p>
                <p className="font-bold text-[#302638]">{promo.storeName}</p>
              </div>
              <div className="bg-[#F1EBF5] rounded-xl p-4">
                <p className="text-xs text-[#62586B] mb-1">Vigencia</p>
                <p className="font-bold text-[#302638]">{promo.id.startsWith("demo-") ? "No aplica · Demo" : `Hasta el ${promo.validUntil}`}</p>
              </div>
            </div>
            <div className="border-t border-[#E4DDE6] pt-5 mb-6">
              <p className="text-xs font-semibold text-[#62586B] mb-2 uppercase tracking-wide">Términos y Condiciones</p>
              <p className="text-sm text-[#62586B]">{promo.terms}</p>
            </div>
            <button
              onClick={() => onSelectStore(promo.storeId)}
              className="w-full bg-[#62477E] text-[#FDF8FF] font-semibold py-4 rounded-xl hover:bg-[#49335F] transition-colors"
            >
              Ver Tienda: {promo.storeName}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MallMapPage({onSelectStore, initialId}: {onSelectStore:(id:string)=>void; initialId?:string}) {
 const levels: Store["floor"][] = ["Sótano 1", "Planta Baja", "Primer Nivel", "Segundo Nivel"];
 const entries=[...stores.map(x=>({...x,kind:"Tienda"})),...restaurants.map(x=>({...x,kind:"Restaurante"})),...services.map(x=>({...x,kind:"Servicio"}))];
 const [floor,setFloor]=useState(entries.find(x=>x.id===initialId)?.floor ?? "Planta Baja");
 const [search,setSearch]=useState(""); const [selected,setSelected]=useState(initialId??""); const [zoom,setZoom]=useState(1);
 const idx=levels.indexOf(floor); const positions=anchors[idx]||{};
 const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
 const matches=entries.filter(x=>norm(x.name).includes(norm(search))); const visible=matches.filter(x=>x.floor===floor); const current=entries.find(x=>x.id===selected&&x.floor===floor);
 const blocks: {name:string; points:string; x:number;y:number}[] = idx===0 ? [
 {name:"SEARS",points:"65,120 175,55 275,115 165,185",x:165,y:120},{name:"LIVERPOOL",points:"790,205 925,205 990,395 850,395",x:891,y:290},{name:"SMART FIT",points:"750,290 810,290 835,360 775,360",x:793,y:325}
 ] : [
 {name:idx===3?"CINEMEX":"SEARS",points:"85,120 195,55 300,115 190,185",x:193,y:120},
 {name:"H&M",points:"270,135 320,105 440,175 390,205",x:352,y:157},
 {name:"LIVERPOOL",points:"790,190 940,190 995,355 845,355",x:892,y:270},
 ...(idx===1?[{name:"SANBORNS",points:"105,270 185,220 300,285 215,345",x:202,y:280}]:idx===2?[{name:"CHEDRAUI",points:"105,270 185,220 300,285 215,345",x:202,y:280},{name:"ZARA",points:"250,205 300,175 405,235 405,295 350,270",x:335,y:231}]:[{name:"¡RECÓRCHOLIS!",points:"480,285 650,295 650,350 470,340",x:560,y:319}])];
 const neutral=idx===0?[]:["65,235 130,195 155,210 90,250","190,190 250,155 270,170 210,205","440,180 570,205 570,235 420,215","585,205 770,205 780,240 585,240","470,250 650,255 650,280 470,275","675,255 760,255 785,340 690,335",...(idx===3?["105,270 165,240 235,280 175,315","245,245 280,225 420,300 385,320"]:[])];
 return <div className="redesign-shell"><div className="redesign-kicker">ORIENTACIÓN · PARQUE TEZONTLE</div><h1 className="redesign-title">Encuentra tu destino</h1><p className="text-sm text-[#62586B] mb-5">Explora los cuatro niveles del centro comercial.</p><div className="map-tabs">{[...levels].reverse().map(f=><button key={f} aria-pressed={floor===f} onClick={()=>{setFloor(f);setSelected("");setZoom(1)}}>{f}</button>)}</div><SearchBar value={search} onChange={setSearch} placeholder="Busca una tienda, restaurante o servicio"/>{search.trim()&&<div className="map-tabs mt-3">{levels.map(f=><button key={f} onClick={()=>{setFloor(f);setSelected("");setZoom(1)}}>{f} · {matches.filter(x=>x.floor===f).length}</button>)}</div>}
 <div className="map-layout"><section className="map-panel"><div className="map-toolbar"><strong>{floor}</strong><div><button aria-label="Alejar" onClick={()=>setZoom(z=>Math.max(1,z-.25))}>−</button> {Math.round(zoom*100)}% <button aria-label="Acercar" onClick={()=>setZoom(z=>Math.min(2.5,z+.25))}>+</button><button onClick={()=>setZoom(1)}>Restablecer</button></div></div><div className="map-scroll"><svg viewBox="0 0 1040 450" style={{width:`${zoom*100}%`,minWidth:520}} role="group" aria-label={`Plano esquemático ${floor}`}><path d="M45 140 L195 40 L440 180 Q510 205 585 190 L950 175 L1010 390 L840 410 L390 390 L300 345 L220 395 L30 270 L110 215 Z" fill="#b7a6c8" transform="translate(0 12)"/><path d="M45 140 L195 40 L440 180 Q510 205 585 190 L950 175 L1010 390 L840 410 L390 390 L300 345 L220 395 L30 270 L110 215 Z" fill="#f1eadc" stroke="#cbbba2" strokeWidth="2"/>{neutral.map((points)=><g key={points}><polygon points={points} fill="#a89bb6" transform="translate(0 7)"/><polygon points={points} fill="#ded5e7" stroke="#b6a6c5"/></g>)}{blocks.map(b=>{const entry=visible.find(x=>norm(x.name)===norm(b.name));const active=!!current&&norm(current.name)===norm(b.name);return <g key={b.name} role={entry?"button":undefined} tabIndex={entry?0:undefined} aria-label={b.name} onClick={()=>entry&&setSelected(entry.id)} onKeyDown={e=>{if(entry&&(e.key==="Enter"||e.key===" ")){e.preventDefault();setSelected(entry.id)}}} style={{cursor:entry?"pointer":"default"}}><polygon points={b.points} fill="#49335f" transform="translate(0 9)"/><polygon points={b.points} fill={active?"#b38a43":"#765a91"} stroke="#fff" strokeWidth="1.5"/><text x={b.x} y={b.y} textAnchor="middle" fill="white" fontSize="13" fontWeight="700">{b.name}</text></g>})}</svg></div><p className="map-note">Plano esquemático propio basado en las referencias proporcionadas. No está a escala ni permite navegación física. Las áreas sin nombre no tienen asignación verificada.</p></section><aside className="map-panel map-directory"><h2>En este nivel <span>{visible.length}</span></h2>{current&&<div className="map-selection"><strong>{current.name}</strong><p>{current.floor} · {current.kind}</p><p>{positions[current.name]?"Identificado en el plano":"Consulta la ubicación en el directorio oficial"}</p>{current.kind==="Tienda"&&<button className="redesign-action" onClick={()=>onSelectStore(current.id)}>Ver ficha</button>}</div>}<div className="map-list">{visible.sort((a,b)=>a.name.localeCompare(b.name)).map(x=><button key={x.id} aria-pressed={selected===x.id} onClick={()=>setSelected(x.id)}><span>{x.name}</span><small>{positions[x.name]?"En plano":x.kind}</small></button>)}{!visible.length&&<p>No hay coincidencias en este nivel.</p>}</div></aside></div></div>;
}

function LocalesPage({
  onSelectLocal, onContact,
}: {
  onSelectLocal: (id: string) => void; onContact:()=>void;
}) {
  const [filter, setFilter] = useState<"all" | "disponible">("all");
  const [floorFilter, setFloorFilter] = useState<"all" | Store["floor"]>("all");

  const filtered = localSpaces.filter((l) => {
    const matchStatus = filter === "all" || l.status === "disponible";
    const matchFloor = floorFilter === "all" || l.floor === floorFilter;
    return matchStatus && matchFloor;
  });

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#302638] text-[#FDF8FF]">
        <div className="max-w-7xl mx-auto px-4 py-14">
          <p className="text-[#D8BD89] text-sm font-semibold uppercase tracking-widest mb-3">
            Oportunidades Comerciales
          </p>
          <h1
            className="text-4xl md:text-5xl mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Locales Disponibles
          </h1>
          <p className="text-[#FDF8FF]/70 text-lg max-w-2xl">
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap gap-3 mb-8">
          {(["all", "disponible"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                filter === f
                  ? "bg-[#62477E] text-[#FDF8FF] border-[#62477E]"
                  : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6] hover:border-[#62477E]/50"
              }`}
            >
              {f === "all" ? "Todos los Locales" : "Solo Disponibles"}
            </button>
          ))}
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value as typeof floorFilter)}
            className="px-4 py-2 rounded-xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E]"
          >
            <option value="all">Todos los niveles</option>
            <option value="Planta Baja">Planta Baja</option>
            <option value="Sótano 1">Sótano 1</option><option value="Primer Nivel">Primer Nivel</option><option value="Segundo Nivel">Segundo Nivel</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {!filtered.length&&<section className="leasing-empty"><span className="redesign-kicker">ESPACIOS COMERCIALES</span><h2>Tu próximo negocio empieza aquí</h2><p>No hay locales publicados para esta selección. Solicita información sobre disponibilidad y condiciones de arrendamiento.</p><button className="redesign-action" onClick={onContact}>Solicitar información →</button></section>}
          {filtered.map((local) => (
            <button
              key={local.id}
              onClick={() => onSelectLocal(local.id)}
              className="text-left bg-[#FFFFFF] rounded-2xl overflow-hidden border border-[#E4DDE6] hover-lift group"
            >
              <div className="relative h-52 bg-[#EDE7F3] overflow-hidden">
                <ImageWithFallback
                  src={local.image}
                  alt={`Local ${local.code}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  {local.id.startsWith("demo-") ? <span className="demo-label">Disponibilidad no confirmada</span> : <StatusBadge status={local.status} />}
                </div>
                <div className="absolute top-3 right-3 bg-[#302638]/80 backdrop-blur-sm text-[#FDF8FF] text-xs font-bold px-3 py-1 rounded-full">
                  Local {local.code}
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-bold text-[#302638] text-lg">{local.area} m²</p>
                    <p className="text-[#62586B] text-xs">{local.dimensions}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#62477E] font-bold text-sm">{local.price}</p>
                    <p className="text-[#62586B] text-xs">{local.floor}</p>
                  </div>
                </div>
                <p className="text-[#62586B] text-xs mb-3">📍 {local.zone}</p>
                <div className="flex flex-wrap gap-1">
                  {local.features.slice(0, 2).map((f) => (
                    <span key={f} className="text-xs bg-[#F1EBF5] text-[#A79A88] px-2 py-0.5 rounded-full">
                      {f}
                    </span>
                  ))}
                  {local.features.length > 2 && (
                    <span className="text-xs text-[#62586B]">+{local.features.length - 2} más</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Local Detail ─────────────────────────────────────────────────────────────

function LocalDetailPage({
  local,
  onBack,
  isLoggedIn,
  onLogin,
}: {
  local: LocalSpace;
  onBack: () => void;
  isLoggedIn: boolean;
  onLogin: () => void;
}) {
  const [activeImage, setActiveImage] = useState(0);
  const [formSent, setFormSent] = useState(false);
  const [form, setForm] = useState({
    nombre: "",
    empresa: "",
    telefono: "",
    correo: "",
    negocio: "",
    mensaje: "",
  });

  const allImages = [local.image, ...local.gallery];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSent(true);
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button onClick={onBack} className="flex items-center gap-2 text-[#62586B] hover:text-[#302638] mb-6">
          ← Regresar a Locales
        </button>

        <div className="grid lg:grid-cols-2 gap-10">
          <div>
            <div className="rounded-2xl overflow-hidden bg-[#EDE7F3] h-80 mb-3">
              <ImageWithFallback
                src={allImages[activeImage]}
                alt={`Local ${local.code}`}
                className="w-full h-full object-cover"
              />
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                      i === activeImage ? "border-[#62477E]" : "border-transparent"
                    }`}
                  >
                    <ImageWithFallback src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-5 mt-5">
              <h3 className="font-bold text-[#302638] mb-4">Información Comercial</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "ID Local", value: local.code },
                  { label: "Superficie", value: `${local.area} m²` },
                  { label: "Dimensiones", value: local.dimensions },
                  { label: "Nivel", value: local.floor },
                  { label: "Zona", value: local.zone },
                  { label: "Estado", value: local.id.startsWith("demo-") ? "Disponibilidad no confirmada" : local.status === "disponible" ? "Disponible" : "En Negociación" },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-[#62586B] mb-0.5">{item.label}</p>
                    <p className="text-sm font-semibold text-[#302638]">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <p className="text-xs text-[#62586B] mb-2">Características</p>
                <div className="flex flex-wrap gap-2">
                  {local.features.map((f) => (
                    <span key={f} className="text-xs bg-[#F1EBF5] text-[#A79A88] px-3 py-1 rounded-full">
                      ✓ {f}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 p-3 bg-[#62477E]/5 border border-[#62477E]/20 rounded-xl">
                <p className="text-xs text-[#62586B] mb-1">Precio estimado</p>
                <p className="font-bold text-[#62477E] text-lg">{local.price}</p>
                <p className="text-xs text-[#62586B] italic">*Datos de demostración</p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-3 mb-4">
              {local.id.startsWith("demo-") ? <span className="demo-label">Disponibilidad no confirmada</span> : <StatusBadge status={local.status} />}
              <span className="text-[#62586B] text-sm">Local {local.code}</span>
            </div>
            <h1
              className="text-3xl text-[#302638] mb-3"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Local Comercial {local.area} m²
            </h1>
            <p className="text-[#62586B] leading-relaxed mb-6">{local.description}</p>

            {!isLoggedIn ? (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-7 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-[#62477E]/15 text-[#62477E] grid place-items-center text-2xl mb-4">🔐</div>
                <h3 className="text-2xl text-[#302638] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                  Inicia sesión para rentar
                </h3>
                <p className="text-[#62586B] leading-relaxed mb-5">
                  Para solicitar este local necesitamos identificarte. Puedes iniciar sesión o crear tu cuenta gratis.
                </p>
                <button
                  type="button"
                  onClick={onLogin}
                  className="w-full bg-[#62477E] text-[#302638] font-bold py-3.5 rounded-xl hover:bg-[#D8BD89] transition-colors"
                >
                  Iniciar sesión
                </button>
              </div>
            ) : formSent ? (
              <div className="bg-[#173024] border border-[#2D6649] rounded-2xl p-8 text-center animate-fade-in">
                <p className="text-4xl mb-3">✅</p>
                <h3 className="font-bold text-[#8DD0AA] text-xl mb-2">¡Solicitud enviada!</h3>
                <p className="text-[#79BC97] text-sm">
                  Nuestro equipo comercial se pondrá en contacto contigo en un plazo de 24–48 horas hábiles.
                </p>
                <p className="text-[#5E9E7A] text-xs mt-3 italic">*Datos de demostración — No se enviará ningún correo real.</p>
              </div>
            ) : (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-6">
                <h3
                  className="text-xl text-[#302638] mb-5"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Solicitar Información
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "nombre", label: "Nombre completo", type: "text", required: true },
                      { key: "empresa", label: "Empresa / Marca", type: "text", required: false },
                      { key: "telefono", label: "Teléfono", type: "tel", required: true },
                      { key: "correo", label: "Correo electrónico", type: "email", required: true },
                    ].map((field) => (
                      <div key={field.key} className={field.key === "nombre" || field.key === "correo" ? "col-span-2 sm:col-span-1" : ""}>
                        <label className="text-xs text-[#62586B] font-medium mb-1 block">
                          {field.label} {field.required && <span className="text-[#62477E]">*</span>}
                        </label>
                        <input
                          type={field.type}
                          required={field.required}
                          value={(form as Record<string, string>)[field.key]}
                          onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DDE6] text-sm text-[#302638] focus:outline-none focus:border-[#62477E] bg-[#FFFFFF]"
                        />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="text-xs text-[#62586B] font-medium mb-1 block">
                      Giro de negocio <span className="text-[#62477E]">*</span>
                    </label>
                    <select
                      required
                      value={form.negocio}
                      onChange={(e) => setForm({ ...form, negocio: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DDE6] text-sm text-[#302638] focus:outline-none focus:border-[#62477E] bg-[#FFFFFF]"
                    >
                      <option value="">Selecciona una opción</option>
                      {["Moda y Ropa", "Restaurante/Cafetería", "Tecnología", "Belleza y Estética", "Servicios", "Hogar", "Supermercado", "Otro"].map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#62586B] font-medium mb-1 block">Mensaje</label>
                    <textarea
                      rows={3}
                      value={form.mensaje}
                      onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
                      placeholder="Cuéntanos más sobre tu proyecto..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4DDE6] text-sm text-[#302638] focus:outline-none focus:border-[#62477E] resize-none bg-[#FFFFFF]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-[#62477E] text-[#FDF8FF] font-bold py-4 rounded-xl hover:bg-[#49335F] transition-colors"
                  >
                    Enviar Solicitud
                  </button>
                  <p className="text-xs text-center text-[#62586B] italic">
                    *Prototipo de demostración — no se enviarán datos reales.
                  </p>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Restaurants Page ─────────────────────────────────────────────────────────

function RestaurantsPage() {
  const [filter, setFilter] = useState<"all" | "$" | "$$" | "$$$">("all");
  const filtered = restaurants.filter(
    (r) => filter === "all" || r.priceRange === filter
  );

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div
        className="relative h-56 overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #302638 60%, #62477E)",
        }}
      >
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1700625916627-16ad4fb0553c?w=1200&h=400&fit=crop&auto=format"
          alt="Restaurantes"
          className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-40"
        />
        <div className="relative max-w-7xl mx-auto px-4 h-full flex items-center">
          <div>
            <h1
              className="text-4xl md:text-5xl text-white mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Restaurantes
            </h1>
            <p className="text-[#FDF8FF]/70">Sabores del mundo en un solo lugar</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-2 mb-8">
          {(["all", "$", "$$", "$$$"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setFilter(p)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                filter === p
                  ? "bg-[#62477E] text-[#FDF8FF] border-[#62477E]"
                  : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6] hover:border-[#62477E]/50"
              }`}
            >
              {p === "all" ? "Todos" : p === "$" ? "$ Económico" : p === "$$" ? "$$ Medio" : "$$$ Premium"}
            </button>
          ))}
        </div>

        <div className="brand-grid">{filtered.map(r=><article className="brand-tile" key={r.id}><span className="catalog-photo"><ImageWithFallback src={r.image} alt={`Imagen ilustrativa: ${r.name}`} className="catalog-photo-img"/></span><span className="brand-meta"><strong>{r.name}</strong><small>{r.subcategory} · {r.floor}</small></span></article>)}{!filtered.length&&<p>No hay establecimientos para esta selección.</p>}</div>
      </div>
    </div>
  );
}

// ─── Services Page ────────────────────────────────────────────────────────────

function ServicesPage() {
  const subcategories = [...new Set(services.map((s) => s.subcategory))];
  const [filter, setFilter] = useState("all");

  const filtered =
    filter === "all" ? services : services.filter((s) => s.subcategory === filter);

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#FFFFFF] border-b border-[#E4DDE6]">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h1
            className="text-4xl text-[#302638] mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Servicios
          </h1>
          <p className="text-[#62586B]">Todo lo que necesitas en un solo lugar</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
              filter === "all"
                ? "bg-[#62477E] text-[#FDF8FF] border-[#62477E]"
                : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6]"
            }`}
          >
            Todos
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub}
              onClick={() => setFilter(sub)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                filter === sub
                  ? "bg-[#62477E] text-[#FDF8FF] border-[#62477E]"
                  : "bg-[#FFFFFF] text-[#4B3568] border-[#E4DDE6] hover:border-[#62477E]/50"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        <div className="brand-grid">{filtered.map(s=><article className="brand-tile" key={s.id}><span className="catalog-photo"><ImageWithFallback src={s.image} alt={`Imagen ilustrativa: ${s.name}`} className="catalog-photo-img"/></span><span className="brand-meta"><strong>{s.name}</strong><small>{s.subcategory} · {s.floor}</small></span></article>)}{!filtered.length&&<p>No hay establecimientos para esta selección.</p>}</div>
      </div>
    </div>
  );
}

// ─── Directory Page ───────────────────────────────────────────────────────────

function DirectoryPage({
  onSelectStore,
}: {
  onSelectStore: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");

  const [floorFilter,setFloorFilter]=useState("all");
  const allItems = [
    ...stores.map((s) => ({ ...s, type: "Tienda" as const })),
    ...restaurants.map((r) => ({
      id: r.id,
      name: r.name,
      category: "restaurantes" as Category,
      local: r.local,
      floor: r.floor,
      hours: r.hours,
      phone: r.phone,
      type: "Restaurante" as const,
      description: r.description,
    })),
    ...services.map((s) => ({
      id: s.id,
      name: s.name,
      category: "servicios" as Category,
      local: s.local,
      floor: s.floor,
      hours: s.hours,
      phone: s.phone,
      type: "Servicio" as const,
      description: s.description,
    })),
  ];

  const filtered = allItems.filter((item) => {
    const matchSearch =
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.local.toLowerCase().includes(search.toLowerCase());
    const matchCat = cat === "all" || item.category === cat;
    return matchSearch && matchCat && (floorFilter === "all" || item.floor === floorFilter);
  }).sort((a, b) => a.name.localeCompare(b.name));

  const grouped: Record<string, typeof filtered> = {};
  filtered.forEach((item) => {
    const key = item.name[0].toUpperCase();
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  });

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#FFFFFF] border-b border-[#E4DDE6]">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h1
            className="text-4xl text-[#302638] mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Directorio
          </h1>
          <p className="text-[#62586B]">Directorio completo de establecimientos de Parque Tezontle</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1">
            <SearchBar value={search} onChange={setSearch} placeholder="Buscar establecimiento..." />
          </div>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as typeof cat)}
            className="px-4 py-3.5 rounded-2xl border border-[#E4DDE6] text-sm text-[#4B3568] bg-[#FFFFFF] focus:outline-none focus:border-[#62477E] min-w-[200px]"
          >
            <option value="all">Todas las categorías</option>
            {(Object.keys(categoryLabels) as Category[]).map((c) => (
              <option key={c} value={c}>{categoryLabels[c]}</option>
            ))}
          </select><select aria-label="Nivel" value={floorFilter} onChange={e=>setFloorFilter(e.target.value)} className="rounded-xl border p-3 bg-white"><option value="all">Todos los niveles</option>{["Sótano 1","Planta Baja","Primer Nivel","Segundo Nivel"].map(f=><option key={f}>{f}</option>)}</select>
        </div>

        <p className="text-[#62586B] text-sm mb-6">{filtered.length} establecimientos</p>


        {Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([letter, items]) => (
          <div key={letter} className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-[#62477E] rounded-xl flex items-center justify-center">
                <span className="text-[#FDF8FF] font-bold text-lg">{letter}</span>
              </div>
              <div className="flex-1 h-px bg-[#D5CCC0]" />
            </div>
            <div className="space-y-2">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => item.type === "Tienda" && onSelectStore(item.id)}
                  className={`w-full text-left bg-[#FFFFFF] rounded-xl border border-[#E4DDE6] p-4 hover:border-[#62477E]/40 transition-colors flex items-center gap-4 ${item.type !== "Tienda" ? "cursor-default" : "hover:shadow-sm"}`}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: categoryColors[item.category] + "18" }}>
                    <span className="text-lg">{categoryIcons[item.category]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[#302638]">{item.name}</p>
                      <span className="text-xs bg-[#F1EBF5] text-[#A79A88] px-2 py-0.5 rounded-full shrink-0">
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-[#62586B] truncate">{item.description}</p>
                  </div>
                  <div className="text-right shrink-0 hidden sm:block">
                    <p className="text-xs text-[#62586B]">📍 {item.local}</p>
                    <p className="text-xs text-[#62586B]">{item.floor}</p>
                  </div>
                  <div className="text-right shrink-0 hidden md:block">
                    <p className="text-xs text-[#62586B]">{item.hours}</p>
                    <p className="text-xs text-[#62586B]">{item.phone}</p>
                  </div>
                  {item.type === "Tienda" && (
                    <svg className="text-[#62477E] shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Contact Page ─────────────────────────────────────────────────────────────

function ContactPage() {
  const [form, setForm] = useState({
    nombre: "",
    correo: "",
    asunto: "",
    mensaje: "",
  });

  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (sending) return;

    setError("");
    setSending(true);

    try {
      await enviarSolicitud({
        nombre: form.nombre,
        correo: form.correo,
        mensaje:
          `Asunto: ${form.asunto.trim()}\n\n${form.mensaje.trim()}`,
        local_id: null,
      });

      setSent(true);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo enviar el mensaje."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F2]">
      <div className="bg-[#FFFFFF] border-b border-[#E4DDE6]">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h1
            className="text-4xl text-[#302638] mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Contacto
          </h1>

          <p className="text-[#62586B]">
            Estamos aquí para ayudarte
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          <div>
            <h2
              className="text-2xl text-[#302638] mb-6"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Información de Contacto
            </h2>

            <div className="space-y-5 mb-8">
              {[
                {
                  icon: "📍",
                  title: "Ubicación",
                  lines: [
                    "Parque Tezontle",
                    "Iztapalapa, Ciudad de México",
                    "Consulta la dirección en el sitio oficial.",
                  ],
                },
                {
                  icon: "🕐",
                  title: "Horarios de Atención",
                  lines: [
                    "Consulta los horarios vigentes en el sitio oficial.",
                    "Los horarios pueden variar por establecimiento.",
                  ],
                },
                {
                  icon: "📞",
                  title: "Atención al visitante",
                  lines: [
                    "Información general",
                    "Consultas sobre establecimientos y servicios",
                    "Utiliza nuestro formulario de contacto.",
                  ],
                },
                {
                  icon: "✉️",
                  title: "Atención y solicitudes",
                  lines: [
                    "Información sobre locales comerciales",
                    "Consultas de arrendamiento",
                    "Seguimiento de solicitudes",
                  ],
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex gap-4 p-5 bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6]"
                >
                  <span className="text-2xl">
                    {item.icon}
                  </span>

                  <div>
                    <p className="font-bold text-[#302638] mb-1">
                      {item.title}
                    </p>

                    {item.lines.map((line, i) => (
                      <p
                        key={i}
                        className="text-sm text-[#62586B]"
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#F1EBF5] rounded-2xl p-5">
              <h3 className="font-bold text-[#302638] mb-3">
                Sitio oficial
              </h3>

              <a
                href="https://www.parquetezontle.com.mx/"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-[#FFFFFF] text-[#4B3568] text-sm font-semibold py-3 rounded-xl border border-[#E4DDE6] hover:border-[#62477E] transition-colors"
              >
                Visitar Parque Tezontle ↗
              </a>
            </div>
          </div>

          <div>
            <h2
              className="text-2xl text-[#302638] mb-6"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Envíanos un Mensaje
            </h2>

            {sent ? (
              <div className="bg-[#EDF7F0] border border-[#B9DCC5] rounded-2xl p-10 text-center animate-fade-in">
                <p className="text-5xl mb-4">✅</p>

                <h3 className="font-bold text-[#24633F] text-xl mb-2">
                  ¡Mensaje enviado correctamente!
                </h3>

                <p className="text-[#397A53] text-sm">
                  Tu solicitud ha sido registrada en el sistema.
                </p>

                <p className="text-[#397A53] text-xs mt-3">
                  Estado de la solicitud: Pendiente de revisión.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setError("");
                    setForm({
                      nombre: "",
                      correo: "",
                      asunto: "",
                      mensaje: "",
                    });
                  }}
                  className="mt-5 text-[#62477E] font-medium hover:underline text-sm"
                >
                  Enviar otro mensaje
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E4DDE6] p-6 space-y-4"
              >
                {[
                  {
                    key: "nombre",
                    label: "Nombre completo",
                    type: "text",
                    maxLength: 150,
                  },
                  {
                    key: "correo",
                    label: "Correo electrónico",
                    type: "email",
                    maxLength: 254,
                  },
                  {
                    key: "asunto",
                    label: "Asunto",
                    type: "text",
                    maxLength: 150,
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <label
                      htmlFor={`contacto-${field.key}`}
                      className="text-xs text-[#62586B] font-medium mb-1 block"
                    >
                      {field.label}
                      <span className="text-[#62477E]"> *</span>
                    </label>

                    <input
                      id={`contacto-${field.key}`}
                      type={field.type}
                      required
                      maxLength={field.maxLength}
                      disabled={sending}
                      value={
                        (form as Record<string, string>)[field.key]
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [field.key]: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 rounded-xl border border-[#E4DDE6] text-sm text-[#302638] focus:outline-none focus:border-[#62477E] bg-[#FFFFFF]"
                    />
                  </div>
                ))}

                <div>
                  <label
                    htmlFor="contacto-mensaje"
                    className="text-xs text-[#62586B] font-medium mb-1 block"
                  >
                    Mensaje
                    <span className="text-[#62477E]"> *</span>
                  </label>

                  <textarea
                    id="contacto-mensaje"
                    rows={5}
                    required
                    minLength={5}
                    maxLength={1800}
                    disabled={sending}
                    value={form.mensaje}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mensaje: e.target.value,
                      })
                    }
                    placeholder="Escribe tu mensaje aquí..."
                    className="w-full px-4 py-3 rounded-xl border border-[#E4DDE6] text-sm text-[#302638] focus:outline-none focus:border-[#62477E] resize-none bg-[#FFFFFF]"
                  />

                  <p className="text-xs text-[#62586B] text-right mt-1">
                    {form.mensaje.length}/1800
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-[#62477E] text-[#FDF8FF] font-bold py-4 rounded-xl hover:bg-[#49335F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending
                    ? "Enviando mensaje..."
                    : "Enviar Mensaje"}
                </button>

                <p className="text-xs text-center text-[#62586B]">
                  Tu mensaje será registrado para su revisión
                  en este sistema académico.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
// ─── Authentication & Profile ─────────────────────────────────────────────────

type AuthUser = {
  nombre: string;
  email: string;
  telefono?: string;
  role: "usuario" | "admin";
};
async function obtenerPerfil(): Promise<AuthUser> {
  if (!supabase) {
    throw new Error("Supabase no está configurado.");
  }

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new Error("No existe una sesión válida.");
  }

  const usuario = data.user;

  const { data: perfil, error: errorPerfil } = await supabase
    .from("profiles")
    .select("nombre, role")
    .eq("id", usuario.id)
    .single();

  if (errorPerfil || !perfil) {
    throw new Error("No se pudo consultar el perfil.");
  }

  return {
    nombre: perfil.nombre || usuario.email || "Usuario",
    email: usuario.email || "",
    telefono: usuario.user_metadata?.telefono || undefined,
    role: perfil.role === "admin" ? "admin" : "usuario",
  };
}
function LoginPage({
  onLogin,
  onBack,
}: {
  onLogin: (user: AuthUser) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telefono, setTelefono] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");

  if (!supabase) {
    setError("Supabase no está configurado.");
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail.includes("@") || password.length < 6) {
    setError("Ingresa un correo válido y una contraseña de al menos 6 caracteres.");
    return;
  }

  if (mode === "register" && nombre.trim().length < 2) {
    setError("Escribe tu nombre completo.");
    return;
  }

  try {
    if (mode === "register") {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            nombre: nombre.trim(),
            telefono: telefono.trim(),
          },
        },
      });

      if (error) throw error;

      if (!data.session) {
        setError("Revisa tu correo para confirmar tu cuenta.");
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) throw error;
    }

    const user = await obtenerPerfil();
    onLogin(user);

  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "No se pudo completar la autenticación."
    );
  }
};

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#F8F6F2] px-4 py-12">
      <div className="max-w-md mx-auto">
        <button onClick={onBack} className="text-[#624B78] hover:text-[#6F4B9E] mb-6">← Regresar</button>
        <div className="bg-[#FFFFFF] border border-[#E4DDE6] rounded-3xl p-7 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[#62477E] text-white grid place-items-center text-2xl mb-5">PT</div>
          <h1 className="text-3xl text-[#3F2D52] mb-2" style={{ fontFamily: "var(--font-display)" }}>
            {mode === "login" ? "Bienvenido de nuevo" : "Crea tu cuenta"}
          </h1>
          <p className="text-[#62586B] mb-6">
            {mode === "login" ? "Inicia sesión para continuar en Parque Tezontle." : "Crea tu cuenta para consultar locales y enviar solicitudes."}
          </p>

          <div className="grid grid-cols-2 bg-[#F8F6F2] p-1 rounded-xl mb-6">
            <button onClick={() => setMode("login")} className={`py-2.5 rounded-lg text-sm font-semibold ${mode === "login" ? "bg-[#62477E] text-white" : "text-[#5B466F]"}`}>Iniciar sesión</button>
            <button onClick={() => setMode("register")} className={`py-2.5 rounded-lg text-sm font-semibold ${mode === "register" ? "bg-[#62477E] text-white" : "text-[#5B466F]"}`}>Crear cuenta</button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <>
                <label className="block">
                  <span className="label-elegant">Nombre completo</span>
                  <input value={nombre} onChange={e => setNombre(e.target.value)} className="input-elegant" placeholder="Tu nombre" required />
                </label>
                <label className="block">
                  <span className="label-elegant">Teléfono</span>
                  <input value={telefono} onChange={e => setTelefono(e.target.value)} className="input-elegant" placeholder="55 0000 0000" />
                </label>
              </>
            )}
            <label className="block">
              <span className="label-elegant">Correo electrónico</span>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-elegant" placeholder="tu@correo.com" required />
            </label>
            <label className="block">
              <span className="label-elegant">Contraseña</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-elegant" placeholder="Mínimo 6 caracteres" required minLength={6} />
            </label>

            {error && <p className="text-sm text-[#8A4660] bg-[#F5DFE8] border border-[#E4B8CA] rounded-xl p-3">{error}</p>}

            <button type="submit" className="w-full bg-[#62477E] text-white font-bold py-3.5 rounded-xl hover:bg-[#49335F] transition-colors">
              {mode === "login" ? "Entrar a mi cuenta" : "Crear mi cuenta"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ProfilePage({
  user,
  onLogout,
  onNavigate,
}: {
  user: AuthUser;
  onLogout: () => void;
  onNavigate: (page: Page) => void;
}) {
  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#F8F6F2] px-4 py-10">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <p className="eyebrow-elegant">CUENTA PERSONAL</p>
          <h1 className="text-4xl text-[#302638] mt-2" style={{ fontFamily: "var(--font-display)" }}>Mi perfil</h1>
          <p className="text-[#62586B] mt-2">Administra tus datos y continúa con tus solicitudes de locales.</p>
        </div>
        <div className="grid lg:grid-cols-[1fr_1.3fr] gap-5">
          <div className="bg-[#FFFFFF] border border-[#E4DDE6] rounded-3xl p-7">
            <div className="w-16 h-16 rounded-full bg-[#62477E] text-[#302638] grid place-items-center text-xl font-bold mb-5">
              {user.nombre.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-2xl text-[#302638]" style={{ fontFamily: "var(--font-display)" }}>{user.nombre}</h2>
            <p className="text-[#62586B] mt-1">{user.email}</p>
            {user.telefono && (
  <p className="text-[#62586B] mt-1">
    {user.telefono}
  </p>
)}

{user.role === "admin" && (
  <button
    type="button"
    onClick={() => onNavigate("admin")}
    className="mt-6 w-full bg-[#62477E] hover:bg-[#39274D] text-white font-semibold py-3 rounded-xl transition-colors"
  >
    Panel de administración
  </button>
)}

<button
  type="button"
  onClick={onLogout}
  className="mt-3 w-full border border-[#62477E] text-[#62477E] font-semibold py-3 rounded-xl hover:bg-[#F0EAF5] transition-colors"
>
  Cerrar sesión
</button>
          </div>
          <div className="space-y-5">
            <div className="bg-[#FFFFFF] border border-[#E4DDE6] rounded-3xl p-7">
              <p className="eyebrow-elegant">RENTA DE LOCALES</p>
              <h2 className="text-2xl text-[#302638] mt-2 mb-2" style={{ fontFamily: "var(--font-display)" }}>Encuentra tu próximo espacio</h2>
              <p className="text-[#62586B] leading-relaxed mb-5">Explora los locales disponibles y solicita información directamente desde tu cuenta.</p>
              <button onClick={() => onNavigate("locales")} className="bg-[#62477E] text-white font-bold px-5 py-3 rounded-xl hover:bg-[#D8BD89] transition-colors">
                Ver locales disponibles
              </button>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E4DDE6] rounded-3xl p-7">
              <p className="eyebrow-elegant">DATOS DE CUENTA</p>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div><p className="label-elegant">Nombre</p><p className="text-[#302638]">{user.nombre}</p></div>
                <div><p className="label-elegant">Correo</p><p className="text-[#302638] break-all">{user.email}</p></div>
              </div>
              <p className="text-xs text-[#777F88] mt-5">Modo demostración: los datos se guardan localmente en este navegador.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


function AdminPage({
  user,
  onNavigate,
  onLogout,
}: {
  user: AuthUser;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState("Resumen");
  const [edit, setEdit] = useState<RegistroAdmin | null>(null);
  const [original, setOriginal] = useState<string | number | null>(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [floor, setFloor] = useState("Todos");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [groups, setGroups] = useState<
    Record<string, RegistroAdmin[]>
  >({
    Tiendas: [],
    Restaurantes: [],
    Servicios: [],
    Promociones: [],
    Locales: [],
    Solicitudes: [],
  });

  const tables: Record<string, TablaAdmin> = {
    Tiendas: "tiendas",
    Restaurantes: "restaurantes",
    Servicios: "servicios",
    Promociones: "promociones",
    Locales: "locales",
    Solicitudes: "leads",
  };

  const icons: Record<string, string> = {
    Resumen: "▦",
    Tiendas: "▣",
    Restaurantes: "♨",
    Servicios: "◇",
    Promociones: "%",
    Locales: "⌂",
    Solicitudes: "✉",
  };

  const levels = [
    "Sótano 1",
    "Planta Baja",
    "Primer Nivel",
    "Segundo Nivel",
  ];

  const labels: Record<string, string> = {
    nombre: "Nombre",
    titulo: "Título",
    codigo: "Código",
    piso: "Nivel",
    categoria: "Categoría",
    tipo: "Tipo",
    descripcion: "Descripción",
    imagen: "URL de imagen",
    local: "Número de local",
    horario: "Horario",
    telefono: "Teléfono",
    destacada: "Destacada",
    destacado: "Destacado",
    area_m2: "Superficie (m²)",
    precio_mensual: "Precio mensual",
    estado: "Estado",
    descuento: "Descuento",
    vigencia: "Vigencia",
    terminos: "Condiciones",
    tienda_id: "Tienda",
    map_x: "Coordenada X",
    map_y: "Coordenada Y",
    galeria: "Galería",
    etiquetas: "Etiquetas",
    caracteristicas: "Características",
    dimensiones: "Dimensiones",
    zona: "Zona",
    rango_precio: "Rango de precio",
    sitio_web: "Sitio web",
    activa: "Activa",
    activo: "Activo",
    publicada: "Publicada",
    publicado: "Publicado",
    ilustrativa: "Información ilustrativa",
    ilustrativo: "Información ilustrativa",
    correo: "Correo electrónico",
    empresa: "Empresa",
    mensaje: "Mensaje",
    local_id: "Local solicitado",
    created_at: "Fecha de registro",
  };

  const errorText = (error: unknown) => {
    if (error instanceof Error) return error.message;

    if (
      typeof error === "object" &&
      error !== null &&
      "message" in error
    ) {
      return String(error.message);
    }

    return "Ocurrió un error inesperado.";
  };

  const load = async () => {
    setLoading(true);

    try {
      const data = await cargarAdministracion();

      setGroups({
        Tiendas: data.tiendas,
        Restaurantes: data.restaurantes,
        Servicios: data.servicios,
        Promociones: data.promociones,
        Locales: data.locales,
        Solicitudes: data.solicitudes,
      });
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const select = (k: string) => {
    setTab(k);
    setEdit(null);
    setOriginal(null);
    setSearch("");
    setFloor("Todos");
    setPage(1);
    setMessage("");
  };

  const rows = groups[tab] ?? [];

  const recordName = (r: RegistroAdmin) =>
    String(r.nombre ?? r.titulo ?? r.codigo ?? r.id ?? "");

  const filtered = rows.filter((r) => {
    const text = [
      recordName(r),
      r.correo,
      r.categoria,
      r.tipo,
      r.empresa,
      r.estado,
    ]
      .join(" ")
      .toLowerCase();

    return (
      text.includes(search.toLowerCase()) &&
      (floor === "Todos" || r.piso === floor)
    );
  });

  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);

  const templates: Record<string, RegistroAdmin> = {
    Tiendas: {
      nombre: "",
      categoria: "moda",
      local: "Por confirmar",
      piso: "Planta Baja",
      telefono: "",
      horario: "Por confirmar",
      descripcion: "",
      imagen: "",
      galeria: [],
      sitio_web: "",
      etiquetas: [],
      map_x: null,
      map_y: null,
      destacada: false,
      activa: false,
    },

    Restaurantes: {
      nombre: "",
      tipo: "",
      local: "Por confirmar",
      piso: "Planta Baja",
      rango_precio: "Por confirmar",
      horario: "Por confirmar",
      telefono: "",
      descripcion: "",
      imagen: "",
      etiquetas: [],
      destacado: false,
      activo: false,
    },

    Servicios: {
      nombre: "",
      tipo: "",
      local: "Por confirmar",
      piso: "Planta Baja",
      telefono: "",
      horario: "Por confirmar",
      descripcion: "",
      imagen: "",
      etiquetas: [],
      activo: false,
    },

    Promociones: {
      tienda_id: null,
      titulo: "",
      descuento: "",
      descripcion: "",
      vigencia: null,
      imagen: "",
      terminos: "",
      activa: true,
      publicada: false,
      ilustrativa: true,
    },

    Locales: {
      codigo: "",
      area_m2: null,
      piso: "Planta Baja",
      zona: "Ubicación por confirmar",
      estado: "por_confirmar",
      precio_mensual: null,
      descripcion: "",
      imagen: "",
      galeria: [],
      dimensiones: "",
      caracteristicas: [],
      map_x: null,
      map_y: null,
      publicado: false,
      ilustrativo: true,
    },
  };

  const numericFields = [
    "tienda_id",
    "area_m2",
    "precio_mensual",
    "map_x",
    "map_y",
  ];

  const startNew = () => {
    if (!templates[tab]) return;

    setOriginal(null);
    setEdit({ ...templates[tab] });
    setMessage("");
  };

  const startEdit = (r: RegistroAdmin) => {
    setOriginal(r.id as string | number);
    setEdit({ ...r });
    setMessage("");
  };

  const changeField = (key: string, value: unknown) => {
    setEdit((previous) =>
      previous ? { ...previous, [key]: value } : previous
    );
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!edit || !tables[tab] || saving) return;

    const datos = { ...edit };

    if (
      (datos.ilustrativa === true && datos.publicada === true) ||
      (datos.ilustrativo === true && datos.publicado === true)
    ) {
      setMessage(
        "No se puede publicar información ilustrativa como información comercial."
      );
      return;
    }

    if (
      tab === "Promociones" &&
      datos.publicada === true &&
      (!datos.vigencia || !datos.activa)
    ) {
      setMessage(
        "La promoción debe estar activa y tener una vigencia antes de publicarse."
      );
      return;
    }

    if (
      tab === "Locales" &&
      datos.publicado === true &&
      datos.estado === "por_confirmar"
    ) {
      setMessage("Confirma el estado del local antes de publicarlo.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      if (original === null) {
        await agregarRegistro(tables[tab], datos);
      } else {
        await actualizarRegistro(tables[tab], original, datos);
      }

      setEdit(null);
      setOriginal(null);

      await load();
      await cargarCatalogo();

      setMessage("Registro guardado correctamente en Supabase.");
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const hide = async (r: RegistroAdmin) => {
    const tabla = tables[tab];

    if (!tabla || tabla === "leads" || saving) return;

    if (!confirm(`¿Ocultar "${recordName(r)}" del catálogo público?`)) {
      return;
    }

    setSaving(true);

    try {
      await ocultarRegistro(tabla, r.id as string | number);

      setEdit(null);
      await load();
      await cargarCatalogo();

      setMessage("Registro ocultado correctamente.");
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r: RegistroAdmin) => {
    if (!tables[tab] || saving) return;

    const warning =
      tab === "Tiendas"
        ? "\nTambién se pueden eliminar sus promociones relacionadas."
        : "";

    if (
      !confirm(
        `¿Eliminar definitivamente "${recordName(r)}"?` +
          warning +
          "\nEsta acción no se puede deshacer."
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      await eliminarRegistro(tables[tab], r.id as string | number);

      setEdit(null);
      await load();
      await cargarCatalogo();

      setMessage("Registro eliminado de Supabase.");
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const changeLeadStatus = async (
    id: string,
    estado: "pendiente" | "en_revision" | "contactado" | "cerrado"
  ) => {
    setSaving(true);

    try {
      await actualizarSolicitud(id, estado);
      await load();
      setMessage("Estado de la solicitud actualizado.");
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const publicCount = (key: string) =>
    (groups[key] ?? []).filter((r) => {
      if (key === "Tiendas") return r.activa === true;

      if (key === "Restaurantes" || key === "Servicios") {
        return r.activo === true;
      }

      if (key === "Promociones") {
        return r.publicada === true && r.activa === true;
      }

      if (key === "Locales") return r.publicado === true;

      return true;
    }).length;

  const publicationStatus = (r: RegistroAdmin) => {
    if (tab === "Tiendas") {
      return r.activa ? "Activo" : "Inactivo";
    }

    if (tab === "Restaurantes" || tab === "Servicios") {
      return r.activo ? "Activo" : "Inactivo";
    }

    if (tab === "Promociones") {
      return r.publicada && r.activa
        ? "Publicado"
        : "Sin publicar";
    }

    if (tab === "Locales") {
      return r.publicado ? "Publicado" : "Sin publicar";
    }

    return String(r.estado ?? "Pendiente");
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <b>PT</b>
          <div>
            Parque Tezontle
            <small>ADMINISTRACIÓN</small>
          </div>
        </div>

        <p className="admin-menu-label">GESTIÓN DEL PORTAL</p>

        {["Resumen", ...Object.keys(groups)].map((k) => (
          <button
            type="button"
            key={k}
            disabled={saving}
            className={tab === k ? "active" : ""}
            onClick={() => select(k)}
          >
            <span>{icons[k]}</span>
            {k}
          </button>
        ))}

        <div className="admin-side-bottom">
          <button onClick={() => onNavigate("map")}>
            ◇ Ver mapa
          </button>

          <button onClick={() => onNavigate("home")}>
            ↗ Ver sitio web
          </button>

          <button onClick={onLogout}>
            ↪ Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-top">
          <span>Administración / {tab}</span>
          <strong>{user.nombre}</strong>
        </header>

        <div className="admin-body">
          <h1>
            {tab === "Resumen" ? "Panel de control" : tab}
          </h1>

          <p className="admin-muted">
            {tab === "Resumen"
              ? "Gestiona el centro comercial desde un solo lugar."
              : "Consulta y administra la información del catálogo."}
          </p>

          <p className="admin-notice">
            Sesión administrativa activa · Conexión con Supabase.
          </p>

          {message && (
            <p role="status" className="admin-notice">
              {message}
            </p>
          )}

          {loading ? (
            <div className="admin-panel">
              <h2>Cargando información...</h2>
              <p>Consultando la base de datos.</p>
            </div>
          ) : tab === "Resumen" ? (
            <>
              <div className="admin-stats">
                {Object.entries(groups).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => select(k)}
                    className="admin-stat"
                  >
                    <span>{icons[k]}</span>
                    <strong>{v.length}</strong>
                    <small>{k}</small>

                    {k !== "Solicitudes" && (
                      <small>{publicCount(k)} visibles</small>
                    )}
                  </button>
                ))}
              </div>

              <div className="admin-panel">
                <h2>Distribución del catálogo</h2>

                {Object.entries(groups).map(([k, v]) => (
                  <div className="admin-chart" key={k}>
                    <div>
                      {k}
                      <b>{v.length}</b>
                    </div>

                    <div className="admin-track">
                      <span
                        style={{
                          width: `${
                            (v.length /
                              Math.max(
                                1,
                                ...Object.values(groups).map(
                                  (a) => a.length
                                )
                              )) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="admin-panel">
                <h2>Accesos rápidos</h2>

                <div className="admin-actions">
                  {Object.keys(groups).map((k) => (
                    <button key={k} onClick={() => select(k)}>
                      Gestionar {k.toLowerCase()} →
                    </button>
                  ))}

                  <button onClick={() => void load()}>
                    Actualizar información
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="admin-panel">
              <div className="admin-toolbar">
                <h2>Registros · {rows.length}</h2>

                {tab !== "Solicitudes" && (
                  <button
                    className="admin-primary"
                    disabled={saving}
                    onClick={startNew}
                  >
                    + Agregar registro
                  </button>
                )}
              </div>

              <div className="admin-filters">
                <input
                  aria-label="Buscar registros"
                  placeholder="Buscar registro..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />

                {!["Promociones", "Solicitudes"].includes(tab) && (
                  <select
                    aria-label="Filtrar por nivel"
                    value={floor}
                    onChange={(e) => {
                      setFloor(e.target.value);
                      setPage(1);
                    }}
                  >
                    {["Todos", ...levels].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                )}
              </div>

              {edit && tab !== "Solicitudes" && (
                <form className="admin-form" onSubmit={save}>
                  <h2>
                    {original === null
                      ? "Nuevo registro"
                      : "Editar registro"}
                  </h2>

                  <div className="admin-fields">
                    {Object.entries(edit)
                      .filter(
                        ([k]) =>
                          !["id", "created_at", "updated_at"].includes(k)
                      )
                      .map(([k, v]) => (
                        <label key={k}>
                          {labels[k] ?? k}

                          {typeof v === "boolean" ? (
                            <input
                              type="checkbox"
                              checked={v}
                              disabled={saving}
                              onChange={(e) =>
                                changeField(k, e.target.checked)
                              }
                            />
                          ) : k === "piso" ? (
                            <select
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(k, e.target.value)
                              }
                            >
                              {!levels.includes(String(v)) && (
                                <option value={String(v ?? "")}>
                                  {String(v ?? "Seleccionar")}
                                </option>
                              )}

                              {levels.map((f) => (
                                <option key={f}>{f}</option>
                              ))}
                            </select>
                          ) : k === "tienda_id" ? (
                            <select
                              required
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(
                                  k,
                                  e.target.value
                                    ? Number(e.target.value)
                                    : null
                                )
                              }
                            >
                              <option value="">
                                Seleccionar tienda
                              </option>

                              {groups.Tiendas.filter(
                                (t) => t.activa || t.id === v
                              ).map((t) => (
                                <option
                                  key={String(t.id)}
                                  value={String(t.id)}
                                >
                                  {String(t.nombre)} · {String(t.piso)}
                                </option>
                              ))}
                            </select>
                          ) : k === "categoria" ? (
                            <select
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(k, e.target.value)
                              }
                            >
                              {!Object.keys(categoryLabels).includes(
                                String(v)
                              ) && (
                                <option value={String(v ?? "")}>
                                  {String(v ?? "")}
                                </option>
                              )}

                              {Object.entries(categoryLabels).map(
                                ([key, label]) => (
                                  <option key={key} value={key}>
                                    {label}
                                  </option>
                                )
                              )}
                            </select>
                          ) : k === "estado" ? (
                            <select
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(k, e.target.value)
                              }
                            >
                              {Array.from(
                                new Set([
                                  String(v ?? "por_confirmar"),
                                  "por_confirmar",
                                  "disponible",
                                  "en-negociacion",
                                  "ocupado",
                                ])
                              ).map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                          ) : k === "vigencia" ? (
                            <input
                              type="date"
                              value={String(v ?? "").slice(0, 10)}
                              onChange={(e) =>
                                changeField(k, e.target.value || null)
                              }
                            />
                          ) : k === "descripcion" ||
                            k === "terminos" ? (
                            <textarea
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(k, e.target.value)
                              }
                            />
                          ) : Array.isArray(v) ? (
                            <textarea
                              value={v.join("\n")}
                              onChange={(e) =>
                                changeField(
                                  k,
                                  e.target.value.split("\n")
                                )
                              }
                              placeholder="Un elemento por línea"
                            />
                          ) : (
                            <input
                              required={[
                                "nombre",
                                "titulo",
                                "codigo",
                                "area_m2",
                              ].includes(k)}
                              type={
                                numericFields.includes(k)
                                  ? "number"
                                  : "text"
                              }
                              step="any"
                              value={String(v ?? "")}
                              onChange={(e) =>
                                changeField(
                                  k,
                                  numericFields.includes(k)
                                    ? e.target.value === ""
                                      ? null
                                      : Number(e.target.value)
                                    : e.target.value
                                )
                              }
                            />
                          )}
                        </label>
                      ))}
                  </div>

                  {typeof edit.imagen === "string" &&
                    edit.imagen && (
                      <ImageWithFallback
                        src={edit.imagen}
                        alt="Vista previa"
                        className="admin-preview"
                      />
                    )}

                  <div className="admin-actions">
                    <button
                      className="admin-primary"
                      type="submit"
                      disabled={saving}
                    >
                      {saving ? "Guardando..." : "Guardar cambios"}
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setEdit(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Nombre / registro</th>
                      <th>
                        {tab === "Solicitudes"
                          ? "Contacto"
                          : "Nivel / categoría"}
                      </th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filtered
                      .slice((current - 1) * 10, current * 10)
                      .map((r) => (
                        <tr key={String(r.id)}>
                          <td>
                            <div className="admin-record">
                              {typeof r.imagen === "string" &&
                                r.imagen && (
                                  <ImageWithFallback
                                    src={r.imagen}
                                    alt=""
                                    className="admin-thumb"
                                  />
                                )}

                              <strong>{recordName(r)}</strong>
                            </div>

                            {tab === "Solicitudes" && (
                              <p>{String(r.mensaje ?? "")}</p>
                            )}
                          </td>

                          <td>
                            {tab === "Solicitudes" ? (
                              <>
                                <div>{String(r.correo ?? "")}</div>
                                <div>{String(r.telefono ?? "")}</div>
                                <div>{String(r.empresa ?? "")}</div>
                              </>
                            ) : (
                              String(
                                r.piso ??
                                  r.categoria ??
                                  r.tipo ??
                                  "—"
                              )
                            )}
                          </td>

                          <td>{publicationStatus(r)}</td>

                          <td>
                            <div className="admin-actions">
                              {tab === "Solicitudes" ? (
                                <select
                                  disabled={saving}
                                  value={String(r.estado)}
                                  onChange={(e) =>
                                    void changeLeadStatus(
                                      String(r.id),
                                      e.target.value as
                                        | "pendiente"
                                        | "en_revision"
                                        | "contactado"
                                        | "cerrado"
                                    )
                                  }
                                >
                                  <option value="pendiente">
                                    Pendiente
                                  </option>
                                  <option value="en_revision">
                                    En revisión
                                  </option>
                                  <option value="contactado">
                                    Contactado
                                  </option>
                                  <option value="cerrado">
                                    Cerrado
                                  </option>
                                </select>
                              ) : (
                                <>
                                  <button
                                    disabled={saving}
                                    onClick={() => startEdit(r)}
                                  >
                                    Editar
                                  </button>

                                  <button
                                    disabled={saving}
                                    onClick={() => void hide(r)}
                                  >
                                    Ocultar
                                  </button>
                                </>
                              )}

                              <button
                                className="admin-delete"
                                disabled={saving}
                                onClick={() => void remove(r)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>

                {!filtered.length && (
                  <p className="admin-muted">
                    No se encontraron registros.
                  </p>
                )}
              </div>

              <div className="admin-pagination">
                <span>
                  {filtered.length} registros · Página {current} de{" "}
                  {pages}
                </span>

                <div className="admin-actions">
                  <button
                    disabled={current <= 1}
                    onClick={() => setPage(current - 1)}
                  >
                    Anterior
                  </button>

                  <button
                    disabled={current >= pages}
                    onClick={() => setPage(current + 1)}
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [catalogoListo, setCatalogoListo] = useState(false);
  const [errorCatalogo, setErrorCatalogo] = useState("");
  useEffect(() => {
    let activo = true;
    cargarCatalogo().then(() => {
      if (activo) setCatalogoListo(true);
    }).catch((error: unknown) => {
      if (activo) setErrorCatalogo(error instanceof Error ? error.message : "No se pudo cargar el catálogo");
    });
    return () => { activo = false; };
  }, []);
  const [page, setPage] = useState<Page>("home");
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [selectedPromoId, setSelectedPromoId] = useState<string | null>(null);
  const [selectedLocalId, setSelectedLocalId] = useState<string | null>(null);
  const [prevPage, setPrevPage] = useState<Page>("home");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
const [authReady, setAuthReady] = useState(false);

useEffect(() => {
  const client = supabase;

  if (!client) {
    setAuthReady(true);
    return;
  }

  let activo = true;
  let revision = 0;

  const { data: { subscription } } =
    client.auth.onAuthStateChange((_event, session) => {
      const actual = ++revision;

      if (!session) {
        setAuthUser(null);
        setAuthReady(true);
        return;
      }

      setTimeout(async () => {
        if (!activo || actual !== revision) return;

        try {
          const usuario = await obtenerPerfil();

          if (activo && actual === revision) {
            setAuthUser(usuario);
          }
        } catch (error) {
          if (activo && actual === revision) {
            setAuthUser(null);
            console.error("Error al recuperar la sesión:", error);
          }
        } finally {
          if (activo && actual === revision) {
            setAuthReady(true);
          }
        }
      }, 0);
    });

  return () => {
    activo = false;
    subscription.unsubscribe();
  };
}, []);
  const navigate = (p: Page) => {
    setPrevPage(page);
    setPage(p);
    window.scrollTo({ top: 0 });
  };

  const selectStore = (id: string) => {
    setSelectedStoreId(id);
    navigate("store-detail");
  };

  const selectPromotion = (id: string) => {
    setSelectedPromoId(id);
    navigate("promotion-detail");
  };

  const selectLocal = (id: string) => {
    setSelectedLocalId(id);
    navigate("local-detail");
  };

  const handleLogin = (user: AuthUser) => {
    setAuthUser(user);
    navigate(user.role === "admin" ? "admin" : "home");
  };

 const handleLogout = async () => {
  if (supabase) {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Error al cerrar sesión:", error.message);
      alert("No se pudo cerrar la sesión. Intenta nuevamente.");
      return;
    }
  }

  try {
    localStorage.removeItem("plazaTezontleUser");
  } catch {
    console.warn("No se pudo limpiar el almacenamiento local.");
  }

  setAuthUser(null);
  navigate("home");
};

  const selectedStore = selectedStoreId ? stores.find((s) => s.id === selectedStoreId) : null;
  const selectedPromo = selectedPromoId ? promotions.find((p) => p.id === selectedPromoId) : null;
  const selectedLocal = selectedLocalId ? localSpaces.find((l) => l.id === selectedLocalId) : null;

  const renderPage = () => {
    switch (page) {
      case "home":
        return (
          <HomePage
            navigate={navigate}
            onSelectStore={selectStore}
            onSelectPromotion={selectPromotion}
          />
        );
      case "stores":
        return <StoresPage onSelectStore={selectStore} />;
      case "store-detail":
        return selectedStore ? (
          <StoreDetailPage
            store={selectedStore}
            onBack={() => navigate(prevPage === "store-detail" ? "stores" : prevPage)}
            navigateToMap={() => navigate("map")}
            onSelectPromotion={selectPromotion}
          />
        ) : null;
      case "map":
        return <MallMapPage onSelectStore={selectStore} initialId={prevPage === "store-detail" ? selectedStoreId ?? undefined : undefined} />;
      case "promotions":
        return <PromotionsPage onSelectPromotion={selectPromotion} />;
      case "promotion-detail":
        return selectedPromo ? (
          <PromotionDetailPage
            promo={selectedPromo}
            onBack={() => navigate("promotions")}
            onSelectStore={selectStore}
          />
        ) : null;
      case "locales":
        return <LocalesPage onSelectLocal={selectLocal} onContact={()=>navigate("contact")} />;
      case "local-detail":
        return selectedLocal ? (
          <LocalDetailPage
            local={selectedLocal}
            onBack={() => navigate("locales")}
            isLoggedIn={!!authUser}
            onLogin={() => navigate("login")}
          />
        ) : null;
      case "restaurants":
        return <RestaurantsPage />;
      case "services":
        return <ServicesPage />;
      case "directory":
        return <DirectoryPage onSelectStore={selectStore} />;
      case "contact":
        return <ContactPage />;
      case "login":
        return <LoginPage onLogin={handleLogin} onBack={() => navigate(prevPage === "login" ? "home" : prevPage)} />;
      case "profile":
        return authUser ? (
          <ProfilePage user={authUser} onLogout={handleLogout} onNavigate={navigate} />
        ) : (
          <LoginPage onLogin={handleLogin} onBack={() => navigate("home")} />
        );
      case "admin":
  return supabase && authUser?.role === "admin" ? (
    <AdminPage
      user={authUser}
      onNavigate={navigate}
      onLogout={handleLogout}
    />
  ) : (
    <LoginPage
      onLogin={handleLogin}
      onBack={() => navigate("home")}
    />
  );

default:
  return null;
    }
  };

  if (errorCatalogo) return (
    <main style={{ padding: 32 }}>
      <h1>No se pudo cargar el catálogo</h1>
      <p>{errorCatalogo}</p>
      <button onClick={() => window.location.reload()}>Reintentar</button>
    </main>
  );
  if (!catalogoListo) return <main style={{ padding: 32 }}>Cargando catálogo…</main>;
if (!authReady) {
  return <main style={{ padding: 32 }}>Verificando sesión…</main>;
}
  return (
  <div className="min-h-screen bg-[#F8F6F2]">
    {page !== "admin" && <Header currentPage={page} navigate={navigate} isLoggedIn={!!authUser} />}
    <main className="animate-fade-in" key={page}>
      {renderPage()}
    </main>
  </div>
);
}
