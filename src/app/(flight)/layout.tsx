"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminReturnLink } from "@/components/admin-return-link";
import { useEffect, useState } from "react";

const desktopNavItems = [
  { href: "/penerbangan", label: "Penerbangan" },
  { href: "/penumpang", label: "Penumpang" },
  {
    href: "/tentang",
    label: "Tentang",
    items: [
      { href: "/tentang", label: "Profil Bandara" },
      { href: "/fasilitas", label: "Fasilitas Bandara" },
      { href: "/regulasi", label: "Regulasi" },
      { href: "/ppid", label: "PPID" },
      { href: "/unit-kerja", label: "Unit Kerja" },
    ],
  },
  {
    href: "/jelajah-sabu",
    label: "Jelajah Sabu",
    items: [
      { href: "/jelajah-sabu", label: "Jelajah Sabu" },
      { href: "/destinasi-wisata", label: "Destinasi Wisata" },
      { href: "/transportasi-akses", label: "Transportasi & Akses" },
      { href: "/akomodasi-penginapan", label: "Akomodasi" },
    ],
  },
  {
    href: "/informasi",
    label: "Informasi",
    items: [
      { href: "/informasi", label: "Informasi" },
      { href: "/dokumen-publik", label: "Dokumen Publik" },
      { href: "/informasi-berkala", label: "Informasi Berkala" },
      { href: "/informasi-serta-merta", label: "Informasi Serta Merta" },
      { href: "/informasi-setiap-saat", label: "Informasi Setiap Saat" },
      { href: "/informasi-dikecualikan", label: "Informasi yang Dikecualikan" },
    ],
  },
  {
    href: "/layanan-informasi",
    label: "Layanan Informasi",
    items: [
      { href: "/layanan-informasi#daftar-informasi", label: "Daftar Informasi Publik" },
      {
        href: "/layanan-informasi#maklumat-pelayanan",
        label: "Maklumat Pelayanan",
      },
      {
        href: "/layanan-informasi#standar-biaya",
        label: "Standar Biaya",
      },
      {
        href: "/layanan-informasi#prosedur",
        label: "Prosedur Permohonan Informasi",
      },
      {
        href: "/layanan-informasi#keberatan",
        label: "Prosedur Permohonan Keberatan",
      },
      {
        href: "/layanan-informasi#sengketa",
        label: "Prosedur Sengketa Informasi",
      },
      {
        href: "/layanan-informasi#hak-hak-pemohon",
        label: "Hak-Hak Pemohon Informasi",
      },
      { href: "/layanan-informasi#formulir", label: "Formulir Layanan" },
      {
        href: "/layanan-informasi#estimasi-waktu-pelayanan",
        label: "Estimasi Waktu Pelayanann",
      },
      {
        href: "/layanan-informasi#jadwal-pelayanan-informasi-publik",
        label: "Jadwal Pelayanan Informasi Publik",
      },
      { href: "/layanan-informasi#pengaduan", label: "Informasi & Pengaduan" },
    ],
  },
  { href: "/bantuan", label: "Bantuan" },
];

const mobileNavItems: { href: string; label: string; icon: string }[] = [];

const aboutSidebarItems = [
  { href: "/fasilitas", label: "Fasilitas", icon: "fa-couch" },
  { href: "/regulasi", label: "Regulasi", icon: "fa-scale-balanced" },
  { href: "/ppid", label: "PPID", icon: "fa-circle-info" },
  { href: "/unit-kerja", label: "Unit Kerja", icon: "fa-user-tie" },
];

const exploreSidebarItems = [
  { href: "/destinasi-wisata", label: "Destinasi Wisata", icon: "fa-location-dot" },
  { href: "/transportasi-akses", label: "Transportasi & Akses", icon: "fa-car" },
  { href: "/akomodasi-penginapan", label: "Akomodasi", icon: "fa-house" },
];

const informationSidebarItems = [
  { href: "/informasi-berkala", label: "Informasi Berkala", icon: "fa-calendar-check" },
  { href: "/dokumen-publik", label: "Dokumen Publik", icon: "fa-file-pdf" },
  { href: "/informasi-serta-merta", label: "Informasi Serta Merta", icon: "fa-newspaper" },
  { href: "/informasi-setiap-saat", label: "Informasi Setiap Saat", icon: "fa-file-lines" },
  {
    href: "/informasi-dikecualikan",
    label: "Informasi yang Dikecualikan",
    icon: "fa-circle-exclamation",
  },
];

const serviceSidebarItems = [
  {
    href: "/layanan-informasi#daftar-informasi",
    label: "Daftar Informasi Publik",
    icon: "fa-list",
  },
  {
    href: "/layanan-informasi#maklumat-pelayanan",
    label: "Maklumat Pelayanan",
    icon: "fa-bullhorn",
  },
  {
    href: "/layanan-informasi#standar-biaya",
    label: "Standar Biaya",
    icon: "fa-chart-line",
  },
  {
    href: "/layanan-informasi#prosedur",
    label: "Prosedur Permohonan Informasi",
    icon: "fa-route",
  },
  {
    href: "/layanan-informasi#keberatan",
    label: "Prosedur Permohonan Keberatan",
    icon: "fa-file-shield",
  },
  {
    href: "/layanan-informasi#sengketa",
    label: "Prosedur Sengketa Informasi",
    icon: "fa-gavel",
  },
  {
    href: "/layanan-informasi#hak-hak-pemohon",
    label: "Hak-Hak Pemohon Informasi",
    icon: "fa-hand-holding-heart",
  },
  {
    href: "/layanan-informasi#formulir",
    label: "Formulir Layanan",
    icon: "fa-pen-to-square",
  },
  {
    href: "/layanan-informasi#estimasi-waktu-pelayanan",
    label: "Estimasi Waktu Pelayanan",
    icon: "fa-clock",
  },
  {
    href: "/layanan-informasi#jadwal-pelayanan-informasi-publik",
    label: "Jadwal Pelayanan Informasi Publik",
    icon: "fa-calendar-check",
  },
  {
    href: "/layanan-informasi#pengaduan",
    label: "Informasi & Pengaduan",
    icon: "fa-headset",
  },
];

const serviceSectionIds = [
  "daftar-informasi",
  "maklumat-pelayanan",
  "standar-biaya",
  "prosedur",
  "keberatan",
  "sengketa",
  "hak-hak-pemohon",
  "estimasi-waktu-pelayanan",
  "jadwal-pelayanan-informasi-publik",
  "formulir",
  "pengaduan",
];

const aboutRoutes = new Set(["/tentang", "/fasilitas", "/regulasi", "/ppid", "/unit-kerja"]);
const exploreRoutes = new Set([
  "/jelajah-sabu",
  "/destinasi-wisata",
  "/transportasi-akses",
  "/akomodasi-penginapan",
]);
const informationRoutes = new Set([
  "/informasi",
  "/informasi-berkala",
  "/dokumen-publik",
  "/informasi-serta-merta",
  "/informasi-setiap-saat",
  "/informasi-dikecualikan",
]);
const serviceRoutes = new Set(["/layanan-informasi"]);

const socialLinks = [
  {
    href: "https://www.facebook.com/tardamusabuairport",
    icon: "fa-facebook-f",
    label: "Facebook",
  },
  {
    href: "https://www.instagram.com/tardamuairport?igsh=MTdzdHhwa3gwZm50Zg==",
    icon: "fa-instagram",
    label: "Instagram",
  },
  {
    href: "https://www.youtube.com/channel/UCGdlwT6j283tcnpAM7lfEgw",
    icon: "fa-youtube",
    label: "YouTube",
  },
  {
    href: "https://www.tiktok.com/@tardamuairport",
    icon: "fa-tiktok",
    label: "TikTok",
  },
];

function BrandLogo({ footer = false }: { footer?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/assets/images/logo-sau.png"
        alt="Logo Bandara"
        width={footer ? 48 : 44}
        height={footer ? 48 : 44}
        className={footer ? "h-12 w-auto object-contain" : "h-11 w-auto object-contain"}
      />

      <div className="flex flex-col leading-none">
        {footer ? (
          <div className="flex flex-col font-['Outfit',sans-serif] text-[20px] font-extrabold uppercase leading-[1.05] tracking-[0.04em]">
            <span className="text-white">BANDAR UDARA</span>
            <span className="text-[#facc15]">TARDAMU</span>
          </div>
        ) : (
          <span className="font-['Outfit',sans-serif] text-[16px] font-extrabold tracking-[0.04em] text-white">
            BANDARA <span className="text-[#facc15]">TARDAMU</span>
          </span>
        )}
        {!footer && (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-gray-400">
            SABU RAIJUA - NTT
          </span>
        )}
      </div>
    </div>
  );
}

export default function FlightLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  const isInformationList = pathname === "/informasi-serta-merta";
  const isAboutSidebar = aboutRoutes.has(pathname);
  const isExploreSidebar = exploreRoutes.has(pathname);
  const isInformationActive = informationRoutes.has(pathname) || isInformationList;
  const isInformationSidebar =
    pathname === "/informasi" ||
    pathname === "/informasi-berkala" ||
    pathname === "/dokumen-publik" ||
    isInformationList ||
    pathname === "/informasi-setiap-saat" ||
    pathname === "/informasi-dikecualikan";
  const isServiceSidebar = serviceRoutes.has(pathname);
  const isSectionSidebar =
    isAboutSidebar || isExploreSidebar || isInformationSidebar || isServiceSidebar;
  const hideMobileHeaderButton = pathname === "/penerbangan" || pathname === "/bantuan" || pathname === "/penumpang";
  const sidebarItems = isAboutSidebar
    ? aboutSidebarItems
    : isExploreSidebar
      ? exploreSidebarItems
      : isInformationSidebar
        ? informationSidebarItems
        : isServiceSidebar
          ? serviceSidebarItems
          : mobileNavItems;

  const isItemActive = (href: string) => {
    if (href.startsWith("/layanan-informasi#")) {
      const [basePath, hashId] = href.split("#");
      if (pathname !== basePath) return false;
      if (!currentHash) return hashId === "daftar-informasi";
      return currentHash === `#${hashId}`;
    }
    return pathname === href;
  };

  const isNavGroupActive = (href: string) => {
    if (href === "/tentang") return aboutRoutes.has(pathname);
    if (href === "/jelajah-sabu") return exploreRoutes.has(pathname);
    if (href === "/informasi") return isInformationActive;
    if (href === "/informasi-serta-merta") return pathname === "/informasi-serta-merta";
    if (href === "/layanan-informasi") return serviceRoutes.has(pathname);
    return pathname === href;
  };

  const isDesktopItemActive = (item: (typeof desktopNavItems)[number]) =>
    isNavGroupActive(item.href) || Boolean(item.items?.some((subItem) => isItemActive(subItem.href)));

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const syncHash = () => {
      setCurrentHash(window.location.hash);
    };

    syncHash();
    window.addEventListener("hashchange", syncHash);

    return () => {
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  useEffect(() => {
    if (pathname !== "/layanan-informasi") return;

    const setSectionFromScroll = () => {
      const sections = serviceSectionIds
        .map((id) => document.getElementById(id))
        .filter((section): section is HTMLElement => Boolean(section));

      if (sections.length === 0) return;

      // Check if user is at the bottom of the page
      const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50;
      if (isAtBottom) {
        setCurrentHash(`#${sections[sections.length - 1].id}`);
        return;
      }

      const currentSection = sections.reduce((activeSection, section) => {
        const sectionTop = section.getBoundingClientRect().top;
        const activeTop = activeSection.getBoundingClientRect().top;
        const headerOffset = 200; // Offset increased slightly to ensure smooth triggering

        if (sectionTop <= headerOffset && sectionTop > activeTop) {
          return section;
        }

        return activeSection;
      }, sections[0]);

      setCurrentHash(`#${currentSection.id}`);
    };

    // Run initially and after a short delay for DOM hydration
    setSectionFromScroll();
    const timeoutId = setTimeout(setSectionFromScroll, 300);

    window.addEventListener("scroll", setSectionFromScroll, { passive: true });
    window.addEventListener("resize", setSectionFromScroll);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("scroll", setSectionFromScroll);
      window.removeEventListener("resize", setSectionFromScroll);
    };
  }, [pathname]);

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Poppins:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="/css/fa-subset.css"
      />

      <div className="min-h-screen overflow-x-hidden bg-[#111928] text-white font-[Poppins,sans-serif] leading-relaxed">
        <header className="fixed left-0 right-0 top-0 z-[100] border-b border-white/10 bg-[#111928]/80 backdrop-blur-md">
          <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
            <Link href="/" className="shrink-0">
              <BrandLogo />
            </Link>

            <div className="hidden items-center space-x-8 text-sm font-medium lg:flex">
              {pathname !== "/" && (
                <Link
                  href="/"
                  aria-label="Kembali ke beranda"
                  title="Beranda"
                  className="group flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-gray-300 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#facc15]/70 hover:bg-[#facc15]/10 hover:text-[#facc15] hover:shadow-[0_10px_26px_rgba(0,0,0,0.22)]"
                >
                  <i className="fa-solid fa-house text-[13px] transition-transform duration-300 group-hover:scale-110"></i>
                </Link>
              )}

              {desktopNavItems.map((item) => {
                const active = isDesktopItemActive(item);
                return item.items ? (
                  <div key={item.href} className="group relative py-2">
                    <span
                      className={`relative inline-flex items-center gap-1.5 py-1 text-sm font-medium transition-colors duration-300 cursor-pointer ${active
                        ? "font-semibold text-[#facc15]"
                        : "text-gray-200 hover:text-[#facc15]"
                        }`}
                    >
                      <Link href={item.href}>{item.label}</Link>
                      <i className="fa-solid fa-chevron-down text-[10px] transition-transform duration-300 group-hover:rotate-180"></i>
                      <span
                        className={`absolute -bottom-1 left-0 h-[2.5px] rounded-full bg-[#facc15] transition-all duration-300 ease-out ${active
                          ? "w-full opacity-100 shadow-[0_0_8px_rgba(250,204,21,0.6)]"
                          : "w-0 opacity-0 group-hover:w-full group-hover:opacity-100"
                          }`}
                      />
                    </span>
                    <div
                      className={`invisible absolute left-0 top-full mt-1 rounded-xl border border-gray-700 bg-[#1f2937] py-2 opacity-0 shadow-2xl transition-all duration-200 group-hover:visible group-hover:opacity-100 ${item.label === "Layanan Informasi" ? "w-72" : "w-56"
                        }`}
                    >
                      {item.items
                        // Saat sedang berada di halaman menu induk, pilihan menu induk itu sendiri
                        // tidak ditampilkan lagi; yang tersisa hanya sub-menunya.
                        .filter((subItem) => !(pathname === item.href && subItem.href === item.href))
                        .map((subItem) => (
                        <Link
                          key={subItem.href}
                          href={subItem.href}
                          className={`block px-4 py-2 text-sm transition hover:bg-gray-700 hover:text-[#facc15] ${isItemActive(subItem.href) ? "bg-gray-700 text-[#facc15]" : "text-gray-300"
                            }`}
                        >
                          {subItem.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative py-2 text-sm font-medium transition-colors duration-300 ${active ? "font-semibold text-[#facc15]" : "text-gray-200 hover:text-[#facc15]"
                      }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`absolute -bottom-1 left-0 h-[2.5px] rounded-full bg-[#facc15] transition-all duration-300 ease-out ${active
                        ? "w-full opacity-100 shadow-[0_0_8px_rgba(250,204,21,0.6)]"
                        : "w-0 opacity-0 group-hover:w-full group-hover:opacity-100"
                        }`}
                    />
                  </Link>
                );
              })}
              <AdminReturnLink />
            </div>

            {!hideMobileHeaderButton && (
              <button
                type="button"
                onClick={() => setIsMenuOpen(true)}
                className="p-2 text-2xl hover:text-[#facc15] lg:hidden"
                aria-label="Buka menu"
              >
                <i className="fa-solid fa-bars"></i>
              </button>
            )}
          </div>
        </header>
        <AdminReturnLink variant="floating" />

        <div
          onClick={() => setIsMenuOpen(false)}
          className={`fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm transition ${isMenuOpen ? "block" : "hidden"}`}
        ></div>

        <aside
          className={`fixed bottom-0 right-0 top-0 z-[120] w-[300px] bg-[#1f2937] shadow-2xl transition-transform duration-300 ${isMenuOpen ? "translate-x-0" : "translate-x-full"
            }`}
        >
          <div className="flex h-full flex-col p-8">
            <div className="mb-12 flex items-center justify-between">
              <span className="text-xs font-bold tracking-widest text-[#facc15]">
                MENU NAVIGASI
              </span>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                className="text-2xl text-gray-400 hover:text-white"
                aria-label="Tutup menu"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <nav className={`flex-1 min-h-0 overflow-y-auto pr-2 flex flex-col ${isSectionSidebar ? "space-y-0" : "space-y-6"}`}>
              {sidebarItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-4 transition ${isSectionSidebar
                    ? `border-b border-white/5 py-4 text-[18px] font-medium ${isItemActive(item.href) ? "text-[#facc15]" : "text-gray-200 hover:text-[#facc15]"
                    }`
                    : `${isItemActive(item.href)
                      ? "text-[#facc15]"
                      : "hover:text-[#facc15]"
                    } text-2xl`
                    }`}
                  style={{
                    fontFamily: isSectionSidebar ? "'Poppins', sans-serif" : "'Playfair Display', serif",
                  }}
                >
                  <i className={`fa-solid ${item.icon} ${isSectionSidebar ? "w-6 text-base" : "text-lg"}`}></i>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto border-t border-white/5 pt-10 text-center">
              <p className="text-xs italic text-gray-500">Bandara Tardamu Sabu Raijua</p>
            </div>
          </div>
        </aside>

        {children}

        <footer className="border-t border-gray-800 bg-black/40 pb-28 pt-20 md:pb-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-16 grid grid-cols-1 items-start gap-12 md:grid-cols-3">
              <div className="order-1 flex flex-col items-start space-y-6">
                <BrandLogo footer />
                <p className="max-w-xs text-sm leading-relaxed text-gray-500">
                  Komitmen kami adalah memberikan pelayanan informasi publik yang transparan
                  dan akuntabel bagi seluruh masyarakat.
                </p>
              </div>

              <div className="order-2">
                <div className="mx-auto flex w-fit flex-col items-center">
                  <h4 className="mb-8 inline-block border-b border-[#facc15]/30 pb-2 text-sm font-bold uppercase tracking-[0.2em] text-white">
                    Kontak Kami
                  </h4>
                  <ul className="space-y-4 self-start text-left">
                    <li className="group flex items-center gap-4">
                      <i className="fa-brands fa-whatsapp text-lg text-[#facc15] transition group-hover:scale-110"></i>
                      <a href="https://wa.me/+6285707190065" target="_blank" rel="noreferrer" className="text-sm text-gray-300 underline decoration-gray-600 underline-offset-4 transition hover:text-[#facc15]">+62 857-0719-0065</a>
                    </li>
                    <li className="group flex items-center gap-4">
                      <i className="fa-solid fa-envelope text-lg text-[#facc15] transition group-hover:scale-110"></i>
                      <span className="text-sm text-gray-300">bandaratardamu@gmail.com</span>
                    </li>
                    <li className="group flex items-center gap-4">
                      <i className="fa-solid fa-location-dot text-lg text-[#facc15] transition group-hover:scale-110"></i>
                      <a
                        href="https://www.google.com/maps/place/Bandar+Udara+Tardamu/@-10.4910406,121.845765,1083m/data=!3m1!1e3!4m6!3m5!1s0x2c51efa802c41119:0xa4ad04e0aea134e6!8m2!3d-10.4941185!4d121.8454013!16s%2Fm%2F0pcftry?entry=ttu&g_ep=EgoyMDI2MDUxMy4wIKXMDSoASAFQAw%3D%3D"
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-gray-300 underline decoration-gray-600 underline-offset-4 transition hover:text-[#facc15]"
                      >
                        Google Maps Location
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="order-3 flex w-fit flex-col items-center md:ml-auto">
                <h4 className="mb-8 inline-block border-b border-[#facc15]/30 pb-2 text-sm font-bold uppercase tracking-[0.2em] text-white">
                  Social Media
                </h4>
                <div className="flex justify-center gap-4">
                  {socialLinks.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={item.label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/5 bg-[#1f2937] text-gray-400 transition-all duration-300 hover:-translate-y-1 hover:bg-[#facc15] hover:text-[#111928]"
                    >
                      <i className={`fa-brands ${item.icon}`}></i>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-4 border-t border-white/5 pt-8 text-[10px] uppercase tracking-[0.2em] text-gray-600 md:flex-row">
              <p>&copy; 2026 Bandar Udara Tardamu Sabu Raijua.</p>
            </div>
          </div>
        </footer>

        <nav className="fixed bottom-0 left-0 right-0 z-[130] flex h-16 items-center justify-around bg-[#111928]/90 px-2 backdrop-blur-md lg:hidden">
          <Link
            href="/penerbangan"
            className={`flex flex-col items-center gap-1 ${pathname === "/penerbangan" ? "text-[#facc15]" : "text-gray-500"}`}
          >
            <i className="fa-solid fa-plane text-lg"></i>
            <span className="text-[10px]">Penerbangan</span>
          </Link>
          <Link
            href="/penumpang"
            className={`flex flex-col items-center gap-1 ${pathname === "/penumpang" ? "text-[#facc15]" : "text-gray-500"}`}
          >
            <i className="fa-solid fa-user text-lg"></i>
            <span className="text-[10px]">Penumpang</span>
          </Link>
          <Link
            href="/tentang"
            className={`flex flex-col items-center gap-1 ${aboutRoutes.has(pathname) ? "text-[#facc15]" : "text-gray-500"
              }`}
          >
            <i className="fa-solid fa-info-circle text-lg"></i>
            <span className="text-[10px]">Tentang</span>
          </Link>
          <Link href="/bantuan" className="-mt-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#111928] bg-[#facc15] text-xl text-[#111928] shadow-[0_0_20px_rgba(250,204,21,0.4)]">
              <i className="fa-solid fa-headset"></i>
            </div>
            <span className="mt-1 text-[10px] font-bold uppercase tracking-tighter text-[#facc15]">
              bantuan
            </span>
          </Link>
          <Link
            href="/jelajah-sabu"
            className={`flex flex-col items-center gap-1 ${exploreRoutes.has(pathname) ? "text-[#facc15]" : "text-gray-500"
              }`}
          >
            <i className="fa-solid fa-umbrella-beach text-lg"></i>
            <span className="text-[10px]">Jelajah</span>
          </Link>
          <Link
            href="/informasi"
            className={`flex flex-col items-center gap-1 ${isInformationActive ? "text-[#facc15]" : "text-gray-500"
              }`}
          >
            <i className="fa-solid fa-newspaper text-lg"></i>
            <span className="text-[10px]">Informasi</span>
          </Link>
          <Link
            href="/layanan-informasi"
            className={`flex flex-col items-center gap-1 ${serviceRoutes.has(pathname) ? "text-[#facc15]" : "text-gray-500"
              }`}
          >
            <i className="fa-solid fa-info-circle text-lg"></i>
            <span className="text-[10px]">Layanan</span>
          </Link>
        </nav>
      </div>
    </>
  );
}
