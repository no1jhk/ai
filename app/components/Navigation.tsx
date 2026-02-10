// app/components/Navigation.tsx
'use client';

import { useState, useEffect } from 'react';

type SectionId = 'hero' | 'video2' | 'gallery' | 'about' | 'contact';

const SECTIONS: { id: SectionId; label: string; shortLabel: string }[] = [
  { id: 'hero', label: 'Works', shortLabel: 'Works' },
  { id: 'video2', label: 'WorkFlow', shortLabel: 'WorkFlow' },
  { id: 'gallery', label: 'GIFs', shortLabel: 'GIFs' },
  { id: 'about', label: 'Pipeline', shortLabel: 'Pipeline' },
  { id: 'contact', label: 'Contact', shortLabel: 'Contact' },
];

export default function Navigation() {
  const [activeSection, setActiveSection] = useState<SectionId>('hero');

  const scrollToSection = (id: SectionId) => {
    const el = document.getElementById(id);
    if (!el) return;

    el.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SectionId);
          }
        });
      },
      {
        threshold: 0.5,
        rootMargin: '-20% 0px -20% 0px',
      }
    );

    SECTIONS.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, []);

  return (
    <nav className="fixed top-0 left-0 w-full z-50">
      {/* 상단 그라디언트 오버레이 */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/50 to-transparent h-24" />

      {/* 컨텐츠 영역 */}
      <div className="relative mx-auto max-w-5xl px-4 md:px-8 py-4">
        {/* 모바일: 메뉴만 중앙 / 데스크탑: 로고 + 메뉴 양쪽 */}
        <div className="flex items-center justify-center md:justify-between">
          
          {/* 로고 - 모바일에서 숨김, md 이상에서 표시 */}
          <button 
            onClick={() => scrollToSection('hero')}
            className="hover:opacity-80 transition hidden md:block"
          >
            <img 
              src="/logo_vea.png" 
              alt="Visual Experiments with AI"
              className="w-[140px] h-auto md:w-[160px]"
            />
          </button>

          {/* 네비게이션 버튼들 */}
          <div className="flex w-full md:w-auto justify-evenly md:justify-end md:space-x-2">
          {SECTIONS.map((item) => (
              // 이전 스타일 (주석):
              // <button
              // key={item.id}
              // onClick={() => scrollToSection(item.id)}
              // className="nav-noto-medium text-gray-300 text-lg tracking-wide md:text-base px-2 py-1"
              // >

              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className="font-semibold md:font-semibold text-gray-300 text-sm md:text-base tracking-normal md:tracking-wide px-2 py-1 group"
              >
              {/* 모바일: 축약형 / 데스크탑: 전체 */}
              <span
                className={`md:hidden inline-block relative transition-opacity duration-200 ${
                  activeSection === item.id ? "opacity-100" : "opacity-50"
                }`}
              >
                {item.shortLabel}
                <span 
                  className={`absolute left-0 bottom-0 h-[1.5px] bg-gray-300 transition-all duration-300 origin-left ${
                    activeSection === item.id
                      ? 'w-full'
                      : 'w-0 group-hover:w-full'
                  }`}
                  style={{ transform: activeSection === item.id ? 'scaleX(1)' : 'scaleX(0)' }}
                />
              </span>

              <span className="hidden md:inline-block relative">
                {item.label}
                <span 
                  className={`absolute left-0 bottom-0 h-[1.5px] bg-gray-300 transition-all duration-300 origin-left ${
                    activeSection === item.id
                      ? 'w-full'
                      : 'w-0'
                  }`}
                />
              </span>
            </button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
