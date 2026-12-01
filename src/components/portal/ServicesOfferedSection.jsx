import React, { useState, useEffect, useRef } from 'react';
import { Baby, Heart, BookOpen, Sparkles } from 'lucide-react';

const STATIONS = [
    {
        id: 'child-minding',
        label: 'Child Minding Station',
        title: 'Child Minding Station',
        desc: 'A secure, supervised, and fun play space equipped with child-friendly educational toys, books, and nursery amenities for infants and toddlers.',
        image: 'https://images.unsplash.com/photo-1576495199011-eb94736d05d6?q=80&w=1200&auto=format&fit=crop',
        icon: Baby,
        cardBg: 'bg-[#F8FAFC]', // Same as the top card in reference
        borderClass: 'border-slate-200/90 hover:border-purple-300',
        textColor: 'text-slate-800',
        descColor: 'text-slate-500',
        iconColor: 'text-[#7030A0]',
        activeRing: 'ring-4 ring-offset-2 ring-[#7030A0]/40 border-[#7030A0]',
        features: [
            {
                title: 'Supervised Play Area',
                desc: 'Child-safe padded play flooring with staff care and supervision.'
            },
            {
                title: 'Educational Toys & Books',
                desc: 'Age-appropriate early learning materials, puzzles, and stories.'
            },
            {
                title: 'Nursery & Resting Space',
                desc: 'Sanitized cots and resting facilities for infants and toddlers.'
            }
        ]
    },
    {
        id: 'mother-child',
        label: 'Mother and Child Care',
        title: 'Mother & Child Care',
        desc: 'A quiet, private lactation room and care space designed for nursing mothers, diaper changes, and maternal support services in full dignity and privacy.',
        image: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?q=80&w=1200&auto=format&fit=crop',
        icon: Heart,
        cardBg: 'bg-[#964BBF]', // Second: lighter purple
        borderClass: 'border-transparent',
        textColor: 'text-white',
        descColor: 'text-purple-100/95',
        iconColor: 'text-[#964BBF]',
        activeRing: 'ring-4 ring-offset-2 ring-purple-300/80 border-white/50',
        features: [
            {
                title: 'Private Lactation Room',
                desc: 'Sound-dampened cubicles with ergonomic nursing chairs for mothers.'
            },
            {
                title: 'Dedicated Milk Storage',
                desc: 'Sanitary refrigeration units reserved strictly for expressed breast milk.'
            },
            {
                title: 'Diaper Changing Station',
                desc: 'Hygienic changing deck with handwashing sinks and sanitizing essentials.'
            }
        ]
    },
    {
        id: 'gad-learning',
        label: 'GAD Learning Resource Center',
        title: 'GAD Learning Center',
        desc: 'A comprehensive knowledge center offering specialized Gender and Development literature, policy guidelines, and interactive resources promoting gender-responsive education.',
        image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=1200&auto=format&fit=crop',
        icon: BookOpen,
        cardBg: 'bg-[#451464]', // Last: darker purple
        borderClass: 'border-transparent',
        textColor: 'text-white',
        descColor: 'text-purple-200/90',
        iconColor: 'text-[#451464]',
        activeRing: 'ring-4 ring-offset-2 ring-purple-400/80 border-white/50',
        features: [
            {
                title: 'National GAD Policy Library',
                desc: 'Philippine laws, CSC circulars, and national gender equality guidelines.'
            },
            {
                title: 'Gender Sensitivity Guides',
                desc: 'Curated empowerment literature, toolkits, and research publications.'
            },
            {
                title: 'Interactive Study Modules',
                desc: 'Learning materials and reference guides for employees and visitors.'
            }
        ]
    }
];

export default function ServicesOfferedSection({ onSelectService }) {
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [hasScrolledIntoView, setHasScrolledIntoView] = useState(false);
    const sectionRef = useRef(null);

    const activeStation = STATIONS[selectedIdx];

    // Fade-in trigger upon first scroll into view
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setHasScrolledIntoView(true);
                    observer.disconnect(); // Animate once on initial scroll
                }
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -40px 0px'
            }
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => observer.disconnect();
    }, []);

    const handleSelectStation = (index) => {
        setSelectedIdx(index);
    };

    return (
        <section
            id="services"
            ref={sectionRef}
            className="w-full bg-white pb-14 sm:pb-18 md:pb-22 lg:pb-24 relative select-none overflow-hidden"
        >
            {/* PURPLE WAVE OVERLAY AT THE TOP OF SERVICES SECTION */}
            <div className="w-full overflow-hidden leading-none pointer-events-none -mt-[1px]">
                <svg
                    className="relative block w-full h-[45px] sm:h-[65px] md:h-[90px] lg:h-[115px]"
                    viewBox="0 0 1440 140"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                >
                    {/* Layer 1: Translucent Purple Wave for Depth */}
                    <path
                        d="M0,0 L1440,0 L1440,55 C1300,110 1140,40 980,90 C820,140 660,45 500,95 C340,145 180,60 0,100 Z"
                        fill="#7030a0"
                        fillOpacity="0.25"
                    />
                    {/* Layer 2: Front Solid Purple Wave */}
                    <path
                        d="M0,0 L1440,0 L1440,35 C1280,90 1100,25 940,70 C780,115 620,30 460,75 C300,120 150,35 0,65 Z"
                        fill="#7030a0"
                    />
                </svg>
            </div>

            {/* EXACT SAME WIDTH & PADDING STRUCTURE AS HERO CONTAINER */}
            <div
                className={`relative z-10 w-full max-w-[1560px] 2xl:max-w-[1720px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 pt-8 sm:pt-12 md:pt-16 transition-all duration-700 ease-out ${
                    hasScrolledIntoView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
                }`}
            >
                {/* SECTION HEADER */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8 md:mb-12">
                    <div>
                        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[#7030a0] uppercase tracking-wider mb-1.5 sm:mb-2">
                            <Sparkles size={15} className="shrink-0 text-[#7030a0]" />
                            <span>DOST-1 Innovation Hub Facilities</span>
                        </div>
                        <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight">
                            SERVICES OFFERED <span className="text-[#7030a0]">&amp; CARE STATIONS</span>
                        </h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md md:text-right">
                        Click any care station to preview its dedicated space and standard accommodation features.
                    </p>
                </div>

                {/* 2-COLUMN MAIN CONTENT: LEFT CARDS STACK + RIGHT PHOTO SHOWCASE */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 xl:gap-10 items-stretch">
                    
                    {/* LEFT COLUMN: 3 RESPONSIVE STACKED CARDS */}
                    <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between gap-3.5 sm:gap-4 md:gap-4.5">
                        {STATIONS.map((station, idx) => {
                            const isSelected = selectedIdx === idx;
                            const IconComponent = station.icon;

                            return (
                                <div
                                    key={station.id}
                                    onClick={() => handleSelectStation(idx)}
                                    className={`group cursor-pointer rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 md:p-6 border transition-all duration-300 relative flex items-center gap-3.5 sm:gap-5 md:gap-6 min-h-[110px] sm:min-h-[130px] md:min-h-[140px] ${station.cardBg} ${station.borderClass} ${
                                        isSelected
                                            ? `${station.activeRing} shadow-xl scale-[1.01] -translate-y-0.5`
                                            : 'opacity-92 hover:opacity-100 shadow-xs hover:shadow-md'
                                    }`}
                                >
                                    {/* Left: Station Icon Inside a Responsive White Rounded Square */}
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-xl sm:rounded-2xl md:rounded-3xl bg-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-105">
                                        <IconComponent className={`w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 shrink-0 ${station.iconColor}`} />
                                    </div>

                                    {/* Middle: Station Title & Description */}
                                    <div className="flex-1 min-w-0">
                                        <h3
                                            className={`text-sm sm:text-base md:text-lg font-black tracking-tight leading-snug ${station.textColor}`}
                                        >
                                            {station.title}
                                        </h3>

                                        <p
                                            className={`text-xs sm:text-[13px] md:text-sm font-medium leading-relaxed mt-1 sm:mt-1.5 line-clamp-3 sm:line-clamp-none ${station.descColor}`}
                                        >
                                            {station.desc}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* RIGHT COLUMN: RESPONSIVE LARGE PHOTO WITH FADING PURPLE OVERLAY */}
                    <div className="lg:col-span-7 xl:col-span-7 flex">
                        <div className="w-full relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-slate-200/80 bg-slate-900 flex flex-col justify-end min-h-[380px] sm:min-h-[460px] md:min-h-[500px] lg:min-h-[520px] group">
                            
                            {/* Station Background Photo */}
                            <img
                                key={activeStation.id}
                                src={activeStation.image}
                                alt={activeStation.title}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                            />

                            {/* Bottom Fading Purple Overlay */}
                            <div className="relative z-10 w-full bg-gradient-to-t from-[#451464] via-[#451464]/90 to-transparent pt-20 sm:pt-28 md:pt-32 pb-5 sm:pb-7 md:pb-8 px-4 sm:px-6 md:px-10">
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-2">
                                    {activeStation.features.map((feat, idx) => (
                                        <React.Fragment key={idx}>
                                            <div className="flex-1 flex flex-col items-start px-1 sm:px-2 md:px-3">
                                                <h5 className="text-xs sm:text-sm md:text-base font-black text-white leading-snug drop-shadow-md">
                                                    {feat.title}
                                                </h5>
                                                <p className="text-[11px] sm:text-xs md:text-[13px] text-purple-100/95 leading-relaxed font-medium mt-1 drop-shadow-xs">
                                                    {feat.desc}
                                                </p>
                                            </div>

                                            {/* Divider: horizontal line on mobile, vertical "|" on tablet & desktop */}
                                            {idx < activeStation.features.length - 1 && (
                                                <>
                                                    <div className="block sm:hidden w-full h-[1px] bg-white/15 my-1" />
                                                    <span className="hidden sm:inline-block text-white/40 text-xl md:text-2xl font-light select-none px-2 md:px-3 self-center">
                                                        |
                                                    </span>
                                                </>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
