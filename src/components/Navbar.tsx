"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Factory,
  Truck,
  HeartPulse,
  ShoppingCart,
  Cloud,
  Database,
  Users,
  Home,
  GraduationCap,
  Plane,
  Cpu,
  Smartphone,
  UserPlus,
  Code2,
  Menu,
  X,
  Bug,
  CloudDownload,
  ContactIcon,
  Settings,
} from "lucide-react";
import { SapIcon } from "./SapIcon";
import {
  FaSackDollar,
  FaPeopleArrows,
} from "react-icons/fa6";
import { motion, AnimatePresence } from "framer-motion";

const industrySolutions = [
  {
    name: "Education",
    sub: "Education Platforms",
    icon: GraduationCap,
    href: "/industries/education",
  },
  {
    name: "Fintech",
    sub: "Financial Technology",
    icon: FaSackDollar,
    href: "/industries/fintech",
  },
  {
    name: "FMCG",
    sub: "Fast-Moving Consumer Goods",
    icon: FaPeopleArrows,
    href: "/industries/fmcg",
  },

  {
    name: "Healthcare",
    sub: "Patient Care Systems",
    icon: HeartPulse,
    href: "/industries/healthcare",
  },
  {
    name: "Logistics & Supply chain",
    sub: "Supply Chain Optimization",
    icon: Truck,
    href: "/industries/logistics",
  },
  {
    name: "Real Estate",
    sub: "Real Estate Platforms",
    icon: Home,
    href: "/industries/real-estate",
  },
  {
    name: "Retail & E-Commerce",
    sub: "Commerce Platforms",
    icon: ShoppingCart,
    href: "/industries/retail",
  },
  {
    name: "Travels & Hospitality",
    sub: "Booking & Travel Systems",
    icon: Plane,
    href: "/industries/travel",
  },
];

const services = {
  "CORE SERVICES": [
    {
      name: "ERP Systems",
      sub: "Enterprise Resource Planning",
      icon: Database,
      href: "/services/erp-systems",
    },
    {
      name: "Artificial Intelligence",
      sub: "AI Development Services",
      icon: Cpu,
      href: "/services/ai-development",
    },
    {
      name: "Custom Software",
      sub: "Tailored software development",
      icon: Code2,
      href: "/services/custom-software",
    },
    {
      name: "Mobile Apps",
      sub: "Native & cross-platform",
      icon: Smartphone,
      href: "/services/mobile-apps-development",
    },
    {
      name: "QA",
      sub: "Quality Assurance Testing",
      icon: Bug,
      href: "/services/qa",
    },
  ],
  "ECOMMERCE DEVELOPMENT": [
    {
      name: "Ecommerce",
      sub: "D2C, B2B and marketplace",
      icon: ShoppingCart,
      href: "/services/ecommerce-development",
    },
    {
      name: "Headless Commerce",
      sub: "API-first commerce solutions",
      icon: Code2,
      href: "/services/headless-commerce-development",
    },
    //  {
    //   name: "Medusajs Development",
    //   sub: "Open-source ecommerce platform",
    //   icon: FaNodeJs,
    //   href: "/services/medusajs-development-company",
    // },
  ],
  "STAFF AUGMENTATION": [
    {
      name: "Team Augmentation",
      sub: "Dedicated Tech Teams",
      icon: UserPlus,
      href: "/services/team-augmentation",
    },
  ],
  "CLOUD & INFRA": [
    {
      name: "Cloud & DevOps",
      sub: "Scalable architecture",
      icon: Cloud,
      href: "/services/cloud-development",
    },
    {
      name: "Cloud Migration",
      sub: "Seamless transitions",
      icon: CloudDownload,
      href: "/services/cloud-migration",
    },
  ],
  SPECIALIZED: [
    {
      name: "SAP Consulting",
      sub: "Enterprise ERP solutions",
      icon: SapIcon,
      href: "/services/sap",
    },
    {
      name: "Data Engineering",
      sub: "Azure & Databricks",
      icon: Database,
      href: "/services/azure-data-engineering",
    },
  ],
};

// For now only the Toughened Glass ERP page is listed; uncomment the others to show them again.
const solutionsMenu = [
  {
    name: "Toughened Glass ERP",
    sub: "ERP for toughened glass",
    icon: Factory,
    href: "/solutions/toughened-glass-erp",
  },
  // {
  //   name: "Manufacturing ERP",
  //   sub: "End-to-end production control",
  //   icon: Settings,
  //   href: "/solutions/manufacturing-erp",
  // },
  // {
  //   name: "Custom ERP Solutions",
  //   sub: "Built around your workflows",
  //   icon: Database,
  //   href: "/solutions/custom-erp",
  // },
  // {
  //   name: "AI-Powered Business Solutions",
  //   sub: "Automation & intelligence",
  //   icon: Cpu,
  //   href: "/solutions/ai-business-solutions",
  // },
];

// Nav items configuration
const navItems = [
  { id: "services", label: "SERVICES", href: "#", hasDropdown: true },
  { id: "solutions", label: "SOLUTIONS", href: "#", hasDropdown: true },
  { id: "industries", label: "INDUSTRIES", href: "#", hasDropdown: true },
  { id: "about", label: "ABOUT US", href: "/about", hasDropdown: false },
  { id: "careers", label: "CAREERS", href: "/careers", hasDropdown: false },
  { id: "contact", label: "CONTACT US", href: "/contact", hasDropdown: false },
];

const Navbar = () => {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDropdownClicked, setIsDropdownClicked] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navRef = useRef<HTMLElement>(null);
  // Centre of the SOLUTIONS heading (px from the window's left edge), so its dropdown opens right below it.
  const [solutionsX, setSolutionsX] = useState<number | null>(null);

  const handleMouseEnter = (id: string) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (id === "solutions") {
      const heading = navRef.current?.querySelector('[data-nav-id="solutions"]');
      if (heading) {
        const h = heading.getBoundingClientRect();
        setSolutionsX(h.left + h.width / 2);
      }
    }
    setHoveredNav(id);
    const item = navItems.find((i) => i.id === id);
    if (item?.hasDropdown) {
      if (activeDropdown !== id) {
        setIsDropdownClicked(false);
      }
      setActiveDropdown(id);
    } else {
      setActiveDropdown(null);
      setIsDropdownClicked(false);
    }
  };

  const handleMouseLeave = () => {
    if (isDropdownClicked) return;

    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }

    closeTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
      setHoveredNav(null);
    }, 450); // 450ms delay for smooth transition
  };

  const handleCloseImmediately = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setActiveDropdown(null);
    setHoveredNav(null);
    setIsDropdownClicked(false);
  };

  const handleHeaderClick = (id: string) => {
    if (activeDropdown === id) {
      if (isDropdownClicked) {
        setActiveDropdown(null);
        setHoveredNav(null);
        setIsDropdownClicked(false);
      } else {
        setIsDropdownClicked(true);
      }
    } else {
      setActiveDropdown(id);
      setHoveredNav(id);
      setIsDropdownClicked(true);
    }
  };

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > window.innerHeight * 0.3) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Check on mount

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Handle click outside desktop dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        !isMobileMenuOpen &&
        navRef.current &&
        !navRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
        setHoveredNav(null);
        setIsDropdownClicked(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  // Prevent scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [isMobileMenuOpen]);

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  // The navbar is fixed over the page; a spacer holds its normal (unscrolled) height in the layout so
  // its shrink/expand animation never moves the page. The height is measured only while the navbar is
  // at rest in its full style: straight away on first load, otherwise once the expand animation
  // (700ms) has finished, so the spacer never follows the animation.
  const headerRef = useRef<HTMLElement>(null);
  const [spacerHeight, setSpacerHeight] = useState<number | null>(null);
  const measuredOnce = useRef(false);
  useEffect(() => {
    if (isScrolled) return;
    const header = headerRef.current;
    if (!header) return;
    const measure = () => setSpacerHeight(header.getBoundingClientRect().height);
    const timer = setTimeout(measure, measuredOnce.current ? 750 : 0);
    measuredOnce.current = true;
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
    };
  }, [isScrolled, pathname]);

  // Handle click outside mobile menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        isMobileMenuOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(event.target as Node)
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  // Determine which nav item is "active" based on the current route
  const getActiveNavId = () => {
    if (pathname === "/about") return "about";
    if (pathname === "/contact") return "contact";
    if (pathname.startsWith("/careers")) return "careers";
    if (pathname.startsWith("/services")) return "services";
    if (pathname.startsWith("/solutions")) return "solutions";
    if (pathname.startsWith("/industries")) return "industries";
    return null;
  };

  const activeNavId = getActiveNavId();

  if (pathname === "/maintenance") return null;

  return (
    <>
    {/* Holds the navbar's normal height in the layout (see spacerHeight). Until it is measured, the
        usual heights are used: 61px on phones, 73px on tablets, 65.5px from 1280px up. */}
    <div
      aria-hidden
      className="h-[61px] w-full shrink-0 md:h-[73px] xl:h-[65.5px]"
      style={spacerHeight ? { height: spacerHeight } : undefined}
    />
    <header ref={headerRef} className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-in-out w-full flex justify-center pointer-events-none ${isScrolled ? 'pt-4' : ''}`}>
      <nav
        ref={navRef}
        className={`pointer-events-auto transition-all duration-700 ease-in-out mx-auto ${isScrolled
          ? "w-[95%] md:max-xl:w-[85%] max-w-[1000px] rounded-full bg-white/75 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-gray-200/60 px-4 md:px-4 xl:px-8 py-1 md:py-0.5"
          : "w-full max-w-full border-b border-gray-100 bg-white px-4 md:px-4 xl:px-10 py-1.5"
          }`}
        onMouseLeave={handleMouseLeave}
      >


        <div
          className="mx-auto flex items-center justify-between relative z-50"
          onMouseLeave={handleMouseLeave}
        >
          {/* Section 1: Logo and Brand Name */}
          <div
            className="flex items-center h-full"
            onMouseEnter={handleCloseImmediately}
          >
            <Link href="/" className="flex items-center">
              <div className="flex gap-x-3 items-center transition-all">
                <div className="flex items-center">
                  <div className={`transition-all duration-700 ease-in-out ${isScrolled ? 'w-10 sm:w-8 md:w-9 lg:w-11' : 'w-12 sm:w-10 md:w-11 lg:w-13'}`}>
                    <Image
                      src="/Logo.png"
                      alt="Livik"
                      width={76}
                      height={76}
                      priority
                      className="w-full h-auto object-contain"
                      sizes="(max-width: 768px) 48px, 56px"
                    />
                  </div>
                </div>
                {/* <div className="flex flex-col justify-center">
                <Image
                  src="/Name-logo.png"
                  alt="Livik"
                  width={150}
                  height={50}
                  className="h-5 sm:h-7 md:h-9 w-auto object-contain"
                  priority
                />
                <div className="text-[8px] md:text-[10px] pl-0.5 font-extrabold text-[#003366]/80 uppercase  whitespace-nowrap">
                  Software Solutions
                </div>
              </div> */}
                <div className={`justify-center transition-all duration-700 ease-in-out overflow-hidden ${isScrolled ? 'max-w-0 opacity-0 ml-0' : 'max-w-[200px] opacity-100'} md:max-xl:hidden`}>
                  {/* <Image
                  src="/Name-logo.png"
                  alt="Livik"
                  width={80}
                  height={50}
                  className="h-5 sm:h-7 md:h-9 w-auto object-contain"
                  priority
                /> */}
                  <div className="text-[28px] md:text-[35px] font-extrabold text-[#003366]/90 whitespace-nowrap">
                    Livi<span className="text-[#33a8d9]">k</span> Tech
                  </div>

                  {/* <div className="text-[8px] md:text-[10px] pl-0.5 font-extrabold text-[#003366]/80 uppercase  whitespace-nowrap">
                  Software Solutions
                </div> */}
                </div>
              </div>
            </Link>
          </div>

          {/* Section 2: Navigation (Services, Industries, About, Contact) */}
          <div className="flex items-center justify-end md:w-full h-full">
            {/* Close Zone Left */}
            <div
              className="hidden md:block flex-1 h-full md:min-w-0 xl:min-w-[20px]"
              onMouseEnter={handleCloseImmediately}
            />

            <div className="hidden md:flex items-center md:gap-0 xl:gap-1 relative justify-center">
              {navItems
                .filter((item) => item.id !== "contact")
                .map((item) => {
                  const isHovered = hoveredNav === item.id;
                  const isActive = activeNavId === item.id;
                  const hasPill = hoveredNav ? isHovered : isActive;

                  const textFlipContent = (
                    <span className="relative inline-flex flex-col overflow-hidden h-[1.2em]">
                      <span
                        className={`inline-block transition-transform duration-1200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isHovered ? "-translate-y-full" : "translate-y-0"
                          }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`inline-block transition-transform duration-1200 ease-[cubic-bezier(0.22,1,0.36,1)] border-b-[1.5px] border-[#003366] pb-[1px] ${isHovered ? "-translate-y-full" : "translate-y-0"
                          }`}
                      >
                        {item.label}
                      </span>
                    </span>
                  );

                  return (
                    <div
                      key={item.id}
                      className="relative flex items-center justify-center cursor-pointer h-full px-1"
                    >
                      {hasPill && (
                        <motion.div
                          layoutId="nav-pill"
                          // Shorter in the shrunk tablet navbar, so it keeps a gap above and below.
                          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 rounded-full bg-[#003366]/[0.07] ${isScrolled ? "md:max-xl:h-7" : ""}`}
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}
                      {item.hasDropdown ? (
                        <span
                          data-nav-id={item.id}
                          onMouseEnter={() => handleMouseEnter(item.id)}
                          onMouseLeave={handleMouseLeave}
                          className={`relative z-10 font-bold tracking-widest md:tracking-normal xl:tracking-widest transition-all duration-700 ease-in-out flex items-center gap-1 px-3 md:px-1.5 xl:px-3 ${isScrolled ? 'text-[12px] md:text-[12px] xl:text-sm py-1.5' : 'text-sm md:text-[13px] xl:text-base py-2'
                            } ${isHovered || isActive
                              ? "text-[#003366]"
                              : "text-black"
                            }`}
                          onClick={() => handleHeaderClick(item.id)}
                        >
                          {textFlipContent}
                          <ChevronDown
                            size={12}
                            strokeWidth={3}
                            className={`transition-all duration-300 translate-y-[1.5px] ${activeDropdown === item.id
                              ? "rotate-180 text-[#003366]"
                              : isHovered
                                ? "text-[#003366]"
                                : "text-black"
                              }`}
                          />
                        </span>
                      ) : (
                        <Link
                          href={item.href}
                          onMouseEnter={() => handleMouseEnter(item.id)}
                          onMouseLeave={handleMouseLeave}
                          className={`relative z-10 font-bold tracking-widest md:tracking-normal xl:tracking-widest flex items-center transition-all duration-700 ease-in-out px-3 md:px-1.5 xl:px-3 ${isScrolled ? 'text-[12px] md:text-[12px] xl:text-sm py-1.5' : 'text-sm md:text-[13px] xl:text-base py-2'
                            } ${isHovered || isActive
                              ? "text-[#003366]"
                              : "text-black"
                            }`}
                        >
                          {textFlipContent}
                        </Link>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Close Zone Right */}
            <div
              className="hidden md:block flex-1 h-full md:min-w-0 xl:min-w-[20px]"
              onMouseEnter={handleCloseImmediately}
            />

            {pathname !== "/contact" && (
              <Link href="/contact" className="hidden md:block shrink-0 md:ml-1 xl:ml-0">
                <button className={`font-extrabold text-white transition-all duration-700 ease-in-out bg-[#004475] border-2 border-[#0b5370] shadow-inner hover:shadow-[0_6px_18px_rgba(3,54,78,0.25)] active:scale-95 tracking-wide ${isScrolled ? 'rounded-[10px] px-3 py-1.5 text-xs whitespace-nowrap' : 'rounded-xl px-4 py-2 text-sm md:max-xl:px-3 md:max-xl:text-xs md:max-xl:whitespace-nowrap'}`}>
                  CONTACT US
                </button>
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              ref={menuButtonRef}
              className="md:hidden p-2 text-[#003366]"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X size={32} /> : <Menu size={32} />}
            </button>
          </div>
        </div>

        {/* Services Dropdown (Mega Menu) */}
        <AnimatePresence>
          {activeDropdown === "services" && (
            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="hidden md:block absolute left-1/2 top-full -translate-x-1/2 w-[90vw] max-w-5xl z-50 origin-top"
              onMouseEnter={() => {
                if (closeTimeoutRef.current) {
                  clearTimeout(closeTimeoutRef.current);
                  closeTimeoutRef.current = null;
                }
              }}
              onMouseLeave={handleMouseLeave}
            >
              <div className="p-6 bg-white border border-gray-300 rounded-b-lg shadow-xl">
                <div className="grid grid-cols-3 gap-8">
                  {[
                    ["CORE SERVICES"],
                    ["ECOMMERCE DEVELOPMENT", "STAFF AUGMENTATION"],
                    ["CLOUD & INFRA", "SPECIALIZED"],
                  ].map((columnCategories, colIdx) => (
                    <motion.div
                      key={colIdx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 + colIdx * 0.05, duration: 0.3 }}
                      className="flex flex-col gap-8"
                    >
                      {columnCategories.map((category) => {
                        const items = services[category as keyof typeof services];
                        if (!items) return null;
                        return (
                          <div key={category}>
                            <span className="text-[15px] font-extrabold text-[#004e8c] uppercase">
                              {category}
                            </span>
                            <div className="mt-6 space-y-6">
                              {items.map((item) => (
                                <Link
                                  key={item.name}
                                  href={item.href}
                                  onClick={() => {
                                    setActiveDropdown(null);
                                    setIsDropdownClicked(false);
                                  }}
                                  className="group flex items-start gap-4 cursor-pointer"
                                >
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#004475] text-white transition-all duration-300">
                                    <item.icon size={22} />
                                  </div>
                                  <div>
                                    <h4 className="text-[14px] font-bold text-[#003366] leading-tight group-hover:text-[#33a8d9] transition-colors">
                                      {item.name}
                                    </h4>
                                    <p className="text-[10px] font-medium text-gray-400 mt-1 leading-tight">
                                      {item.sub}
                                    </p>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Solutions Dropdown: same look as the Industries dropdown (wide panel, two entries per row) */}
        <AnimatePresence>
          {activeDropdown === "solutions" && (
            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="hidden md:block absolute left-1/2 top-full -translate-x-1/2 w-[90vw] max-w-xl z-50 origin-top"
              // Centred straight below the SOLUTIONS heading, kept 16px inside the window. Its positioning
              // box changes (the scrolled navbar's blur makes the navbar itself that box), so the offset
              // is measured against whatever box it is placed in.
              ref={(el) => {
                const box = el?.offsetParent;
                if (!el || !box || solutionsX === null) return;
                const half = el.offsetWidth / 2;
                const centre = Math.min(
                  Math.max(solutionsX, half + 16),
                  window.innerWidth - half - 16,
                );
                el.style.left = `${centre - box.getBoundingClientRect().left}px`;
              }}
              onMouseEnter={() => {
                if (closeTimeoutRef.current) {
                  clearTimeout(closeTimeoutRef.current);
                  closeTimeoutRef.current = null;
                }
              }}
              onMouseLeave={handleMouseLeave}
            >
              <div className="px-4 pt-4 pb-14 bg-white border border-gray-300 rounded-b-lg shadow-xl">
                <div className="mt-2 grid grid-cols-2 gap-x-12 gap-y-6">
                  {solutionsMenu.map((item, idx) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + idx * 0.03, duration: 0.3 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => {
                          setActiveDropdown(null);
                          setIsDropdownClicked(false);
                        }}
                        className="group flex items-start gap-4 cursor-pointer"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#004475] text-white transition-all duration-300">
                          <item.icon size={20} />
                        </div>
                        <div>
                          <h4 className="text-[15px] font-bold text-[#003366] group-hover:text-[#33a8d9] transition-colors">
                            {item.name}
                          </h4>
                          <p className="text-[11px] font-medium text-gray-400 leading-tight">
                            {item.sub}
                          </p>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Industries Dropdown */}
        <AnimatePresence>
          {activeDropdown === "industries" && (
            <motion.div
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="hidden md:block absolute left-1/2 top-full -translate-x-1/2 w-[90vw] max-w-3xl z-50 origin-top"
              onMouseEnter={() => {
                if (closeTimeoutRef.current) {
                  clearTimeout(closeTimeoutRef.current);
                  closeTimeoutRef.current = null;
                }
              }}
              onMouseLeave={handleMouseLeave}
            >
              <div className="p-4 bg-white border border-gray-300 rounded-b-lg shadow-xl">
                <div className="mt-2 grid grid-cols-2 gap-x-12 gap-y-6">
                  {industrySolutions.map((item, idx) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + idx * 0.03, duration: 0.3 }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => {
                          setActiveDropdown(null);
                          setIsDropdownClicked(false);
                        }}
                        className="group flex items-start gap-4 cursor-pointer"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#004475] text-white transition-all duration-300">
                          <item.icon size={20} />
                        </div>
                        <div>
                          <h4 className="text-[15px] font-bold text-[#003366] group-hover:text-[#33a8d9] transition-colors">
                            {item.name}
                          </h4>
                          <p className="text-[11px] font-medium text-gray-400 leading-tight">
                            {item.sub}
                          </p>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              ref={mobileMenuRef}
              initial={{ y: "-100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute top-0 left-0 w-full max-h-[100dvh] overflow-y-auto z-[9999] md:hidden shadow-2xl scrollbar-hide"
              style={{
                backgroundColor: "#0a1220",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {/* Mobile Header (Original Style) */}
              <div className="flex-shrink-0 flex items-center justify-between h-[70px] px-4 border-b border-gray-100 bg-white">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="flex items-center w-10 h-10 sm:w-12 sm:h-12 shrink-0">
                    <Image
                      src="/Logo.png"
                      alt="Livik"
                      width={48}
                      height={48}
                      priority
                      className="w-full h-auto object-contain"
                      sizes="(max-width: 640px) 40px, 48px"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <Image
                      src="/Name-logo.png"
                      alt="Livik"
                      width={100}
                      height={32}
                      className="h-5 sm:h-7 w-auto object-contain"
                      priority
                    />
                    <div className="text-[8px] font-extrabold text-[#003366]/80 uppercase   tracking-tight truncate pl-0.5">
                      Software solutions
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-[#003366] hover:text-blue-600 transition-colors shrink-0"
                >
                  <X size={28} />
                </button>
              </div>

              {/* Menu Content */}
              <div
                className="flex-1 overflow-y-auto px-3 py-2 bg-[#0a1220]"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                {/* Menu Title */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mb-3"
                ></motion.div>

                {/* Navigation Items */}
                <div className="space-y-4 mb-10">
                  {navItems.map((item, idx) => {
                    const isExpanded = activeDropdown === item.id;
                    const isActive = activeNavId === item.id;
                    const isHighlighted = isExpanded || isActive;

                    const renderIcon = () => {
                      const vectorColorClass = isHighlighted
                        ? "text-white"
                        : "text-gray-400 group-hover:text-white";
                      const maskColorClass = isHighlighted
                        ? "bg-white"
                        : "bg-gray-400 group-hover:bg-white";

                      if (item.id === "services") {
                        return (
                          <Settings
                            size={24}
                            className={`transition-all duration-300 ${vectorColorClass}`}
                          />
                        );
                      }
                      if (item.id === "solutions") {
                        return (
                          <Cpu
                            size={24}
                            className={`transition-all duration-300 ${vectorColorClass}`}
                          />
                        );
                      }
                      if (item.id === "industries") {
                        return (
                          <Factory
                            size={24}
                            className={`transition-all duration-300 ${vectorColorClass}`}
                          />
                        );
                      }
                      if (item.id === "contact") {
                        return (
                          <ContactIcon
                            size={24}
                            className={`transition-all duration-300 ${vectorColorClass}`}
                          />
                        );
                      }
                      return (
                        <Users
                          size={24}
                          className={`transition-all duration-300 ${vectorColorClass}`}
                        />
                      );
                    };

                    return (
                      <div key={item.id} className="flex flex-col">
                        <motion.div
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: 0.15 + idx * 0.1,
                            duration: 0.4,
                            ease: "easeOut",
                          }}
                          onClick={() => {
                            if (item.hasDropdown) {
                              setActiveDropdown(isExpanded ? null : item.id);
                            } else {
                              setIsMobileMenuOpen(false);
                            }
                          }}
                          className={`group flex items-center justify-between p-4 rounded-xl transition-all cursor-pointer ${isHighlighted
                            ? "bg-white/5 border-l-4 border-blue-500 shadow-lg"
                            : "hover:bg-white/5 border-l-4 border-transparent"
                            }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-6 h-6">
                              {renderIcon()}
                            </div>
                            {item.hasDropdown ? (
                              <span
                                className={`text-xl font-bold tracking-wide ${isHighlighted ? "text-white" : "text-gray-400 group-hover:text-white"}`}
                              >
                                {item.label}
                              </span>
                            ) : (
                              <Link
                                href={item.href}
                                className={`text-xl font-bold tracking-wide ${isHighlighted ? "text-white" : "text-gray-400 group-hover:text-white"}`}
                                onClick={() => setIsMobileMenuOpen(false)}
                              >
                                {item.label}
                              </Link>
                            )}
                          </div>
                          {item.hasDropdown && (
                            <ChevronDown
                              size={20}
                              className={`transition-transform duration-300 ${isHighlighted ? "rotate-180 text-blue-400" : "text-gray-700"}`}
                            />
                          )}
                        </motion.div>

                        {/* Dropdown Content */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.3 }}
                              className="overflow-hidden pl-10 pr-4"
                            >
                              <div className="py-6 space-y-8">
                                {item.id === "services" ? (
                                  Object.entries(services).map(
                                    ([category, subItems]) => (
                                      <div key={category} className="space-y-4">
                                        <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-widest opacity-80">
                                          {category}
                                        </h4>
                                        <div className="grid grid-cols-1 gap-5">
                                          {subItems.map((subItem) => (
                                            <Link
                                              key={subItem.name}
                                              href={subItem.href}
                                              onClick={() =>
                                                setIsMobileMenuOpen(false)
                                              }
                                              className="flex items-center gap-4 text-base font-bold text-gray-300 hover:text-white transition-colors"
                                            >
                                              <div
                                                className={`h-12 w-12 rounded flex items-center justify-center ${subItem.name === "SAP Consulting" ? "bg-[#004475] text-white" : "bg-blue-500/15 text-blue-400"}`}
                                              >
                                                <subItem.icon size={24} />
                                              </div>
                                              {subItem.name}
                                            </Link>
                                          ))}
                                        </div>
                                      </div>
                                    ),
                                  )
                                ) : (
                                  <div className="grid grid-cols-1 gap-5">
                                    {(item.id === "solutions" ? solutionsMenu : industrySolutions).map((sol) => (
                                      <Link
                                        key={sol.name}
                                        href={sol.href}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="flex items-center gap-4 text-base font-bold text-gray-300 hover:text-white transition-colors"
                                      >
                                        <div className={`${item.id === "solutions" ? "h-12 w-12" : "h-7 w-7"} shrink-0 rounded bg-blue-500/15 flex items-center justify-center text-blue-400`}>
                                          <sol.icon size={item.id === "solutions" ? 24 : 16} />
                                        </div>
                                        {item.id === "solutions" && "sub" in sol ? (
                                          <div className="flex flex-col">
                                            <span>{sol.name}</span>
                                            <span className="text-xs font-medium text-gray-500">{sol.sub}</span>
                                          </div>
                                        ) : (
                                          sol.name
                                        )}
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Background Overlay when dropdown is active */}
      <AnimatePresence>
        {activeDropdown && !isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="hidden md:block fixed inset-0 w-full h-[100vh] bg-black/10 backdrop-blur-sm pointer-events-none"
            style={{ zIndex: -1 }}
          />
        )}
      </AnimatePresence>
    </header>
    </>
  );
};

export default Navbar;
