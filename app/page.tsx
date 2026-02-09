'use client';

import { useEffect, useRef, useState, useCallback } from "react";
type SectionsMap = { [key: string]: HTMLElement | null };
const SECTION_ORDER = ["hero", "video2", "gallery", "about", "contact"] as const;
type SectionId = (typeof SECTION_ORDER)[number];

// Hero 섹션 비디오 리스트
const HERO_VIDEOS = [
  { id: 1, src: '/hero-video.webm', fallback: '/hero-video.mp4' },
  { id: 2, src: '/hero-video-2.webm', fallback: '/hero-video-2.mp4' },
  { id: 3, src: '/hero-video-3.webm', fallback: '/hero-video-3.mp4' },
  { id: 4, src: '/hero-video-4.webm', fallback: '/hero-video-4.mp4' },
];

export default function Home() {
  // 기존 state
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({
    hero: true,
    video2: true,
    gallery: true,
    about: true,
    contact: true,
  });
  const [sectionOffsets, setSectionOffsets] = useState<{ [key: string]: number }>({});
  const [viewportHeight, setViewportHeight] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentHeroVideoIndex, setCurrentHeroVideoIndex] = useState(0);
  
  // Hero 비디오 전환 최적화용 state
  const [isTransitioning, setIsTransitioning] = useState(false);

  // 동적 line-clamp용 state
  const [leftTextLines, setLeftTextLines] = useState(50);
  const [rightTextLines, setRightTextLines] = useState(50);
  const [toolVisibleCount, setToolVisibleCount] = useState(14);

  // 기존 ref
  const sectionsRef = useRef<SectionsMap>({});
  
  // Hero 비디오 refs (3개 모두 관리)
  const heroVideoRefs = useRef<(HTMLVideoElement | null)[]>([null, null, null]);

  // 텍스트 컨테이너 ref
  const leftTextContainerRef = useRef<HTMLDivElement>(null);
  const rightTextContainerRef = useRef<HTMLDivElement>(null);

  // 패럴랙스 최적화용 ref
  const scrollY = useRef(0);
  const rafId = useRef<number | null>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroSubtitleRef = useRef<HTMLParagraphElement>(null);
  const heroArrowRef = useRef<HTMLDivElement>(null);
  const aboutTitleRef = useRef<HTMLHeadingElement>(null);
  const contactPhoneRef = useRef<HTMLDivElement>(null);
  const contactEmailRef = useRef<HTMLAnchorElement>(null);

  // 동적 line-clamp 계산
  const calculateLineClamp = useCallback(() => {
    // 모바일/데스크탑 line-height 추정 (leading-relaxed = 1.625)
    const isMobile = window.innerWidth < 768;
    const fontSize = isMobile ? 16 : 18; // text-base: 16px, text-lg: 18px
    const lineHeight = fontSize * 1.625; // leading-relaxed

    if (leftTextContainerRef.current) {
      const height = leftTextContainerRef.current.clientHeight;
      const lines = Math.floor(height / lineHeight);
      setLeftTextLines(Math.max(1, lines));
    }

    if (rightTextContainerRef.current) {
      const height = rightTextContainerRef.current.clientHeight;
      const lines = Math.floor(height / lineHeight);
      setRightTextLines(Math.max(1, lines));
    }
  }, []);

  // 영상이 끝나면 다음 영상으로 전환
  const handleHeroVideoEnded = () => {
    const nextIndex = (currentHeroVideoIndex + 1) % HERO_VIDEOS.length;
    transitionToVideo(nextIndex);
  };

  // 부드러운 비디오 전환 함수
  const transitionToVideo = (nextIndex: number) => {
    if (nextIndex === currentHeroVideoIndex || isTransitioning) return;
    
    setIsTransitioning(true);
    
    // 다음 비디오 준비 및 재생
    const nextVideo = heroVideoRefs.current[nextIndex];
    if (nextVideo) {
      nextVideo.currentTime = 0;
      nextVideo.play().catch(() => {});
    }
    
    // 페이드 전환 후 인덱스 변경
    setTimeout(() => {
      setCurrentHeroVideoIndex(nextIndex);
      
      // 이전 비디오 정지
      heroVideoRefs.current.forEach((video, idx) => {
        if (video && idx !== nextIndex) {
          video.pause();
          video.currentTime = 0;
        }
      });
      
      setIsTransitioning(false);
    }, 300); // 페이드 시간
  };

  // 특정 비디오로 이동 (네비게이션 클릭)
  const goToHeroVideo = (index: number) => {
    transitionToVideo(index);
  };

  // 초기 비디오 자동재생
  useEffect(() => {
    const firstVideo = heroVideoRefs.current[0];
    if (firstVideo) {
      firstVideo.play().catch(() => {});
    }
  }, []);

  // 툴 리스트 개수 계산
  useEffect(() => {
    const updateToolCount = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setToolVisibleCount(8);
      } else if (width < 1200) {
        setToolVisibleCount(10);
      } else {
        setToolVisibleCount(14);
      }
    };
    
    updateToolCount();
    window.addEventListener('resize', updateToolCount);
    return () => window.removeEventListener('resize', updateToolCount);
  }, []);

  // line-clamp 계산 (리사이즈 대응)
  useEffect(() => {
    calculateLineClamp();
    window.addEventListener('resize', calculateLineClamp);
    
    // 초기 로드 후 약간의 지연 후 다시 계산 (레이아웃 안정화)
    const timeout = setTimeout(calculateLineClamp, 100);
    
    return () => {
      window.removeEventListener('resize', calculateLineClamp);
      clearTimeout(timeout);
    };
  }, [calculateLineClamp]);

  // 스크롤/리사이즈 + 섹션 위치 계산 + 패럴랙스
  useEffect(() => {
    const handleResize = () => setViewportHeight(window.innerHeight);

    // 패럴랙스 업데이트 함수 (RAF 내에서 실행)
    const updateParallax = () => {
      const currentScrollY = scrollY.current;
      const vh = window.innerHeight;

      // hero 섹션 패럴랙스
      const heroOffset = sectionOffsets.hero ?? 0;
      const heroProgress = (currentScrollY - heroOffset) / vh;
      
      if (heroTitleRef.current) {
        heroTitleRef.current.style.transform = `translateY(${heroProgress * -40}px)`;
      }
      if (heroSubtitleRef.current) {
        heroSubtitleRef.current.style.transform = `translateY(${heroProgress * -20}px)`;
      }
      // if (heroArrowRef.current) {
      //   // 모바일에서는 패럴랙스 비활성화 (고정 위치)
      //   const isMobile = window.innerWidth < 768;
      //   if (isMobile) {
      //     heroArrowRef.current.style.transform = `translateX(-50%)`;
      //   } else {
      //     heroArrowRef.current.style.transform = `translate(-50%, ${40 + heroProgress * 30}px)`;
      //   }
      // }

      // about 섹션 패럴랙스
      const aboutOffset = sectionOffsets.about ?? 0;
      const aboutProgress = (currentScrollY - aboutOffset) / vh;
      
      if (aboutTitleRef.current) {
        const isBigScreen = window.innerWidth >= 1600;
        const moveAmount = isBigScreen ? -400 : -150;
        aboutTitleRef.current.style.transform = `translateX(${Math.min(0, aboutProgress * moveAmount)}px)`;
      }

      // contact 섹션 패럴랙스
      const contactOffset = sectionOffsets.contact ?? 0;
      const contactProgress = (currentScrollY - contactOffset) / vh;
      
      if (contactPhoneRef.current) {
        contactPhoneRef.current.style.transform = `translateX(${contactProgress * 120}px)`;
      }
      if (contactEmailRef.current) {
        contactEmailRef.current.style.transform = `translateX(${contactProgress * -80}px)`;
      }
    };

    // RAF 기반 스크롤 핸들러
    const handleScroll = () => {
      scrollY.current = window.scrollY;
      
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
      }
      rafId.current = requestAnimationFrame(updateParallax);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    setViewportHeight(window.innerHeight);

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          setIsVisible(prev => ({
            ...prev,
            [entry.target.id]: entry.isIntersecting,
          }));
        });
      },
      { threshold: 0 }
    );

    const offsets: { [key: string]: number } = {};
    Object.entries(sectionsRef.current).forEach(([id, el]) => {
      if (el) {
        observer.observe(el);
        offsets[id] = el.offsetTop;
      }
    });
    setSectionOffsets(offsets);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (rafId.current) cancelAnimationFrame(rafId.current);
      observer.disconnect();
    };
  }, [sectionOffsets]);

  // 휠 → 섹션 단위 스냅
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (isAnimating) return;

      const delta = e.deltaY;
      if (Math.abs(delta) < 30) return;

      e.preventDefault();

      let nextIndex = currentIndex;
      if (delta > 0 && currentIndex < SECTION_ORDER.length - 1) {
        nextIndex = currentIndex + 1;
      } else if (delta < 0 && currentIndex > 0) {
        nextIndex = currentIndex - 1;
      }

      if (nextIndex === currentIndex) return;

      const nextId: SectionId = SECTION_ORDER[nextIndex];
      const el = sectionsRef.current[nextId];
      if (!el) return;

      setIsAnimating(true);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setCurrentIndex(nextIndex);

      setTimeout(() => setIsAnimating(false), 500);  // 900ms → 600ms
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [currentIndex, isAnimating]);

  return (
    <>
      {/* 1. Hero 섹션 */}
      <section
        id="hero"
        ref={(el) => {
          sectionsRef.current.hero = el;
        }}
        className="relative flex h-screen items-center justify-center overflow-hidden"
        onTouchStart={(e) => {
          const touch = e.touches[0];
          e.currentTarget.dataset.touchStartX = touch.clientX.toString();
        }}
        onTouchEnd={(e) => {
          const startX = parseFloat(e.currentTarget.dataset.touchStartX || '0');
          const endX = e.changedTouches[0].clientX;
          const diff = startX - endX;
          
          // 50px 이상 스와이프 시 전환
          if (Math.abs(diff) > 50) {
            if (diff > 0) {
              // 왼쪽으로 스와이프 → 다음 비디오
              goToHeroVideo((currentHeroVideoIndex + 1) % HERO_VIDEOS.length);
            } else {
              // 오른쪽으로 스와이프 → 이전 비디오
              goToHeroVideo((currentHeroVideoIndex - 1 + HERO_VIDEOS.length) % HERO_VIDEOS.length);
            }
          }
        }}
      >
        {/* 3개 비디오 모두 렌더링, opacity로 전환 */}
        {HERO_VIDEOS.map((video, index) => (
          <video
            key={video.id}
            ref={(el) => {
              heroVideoRefs.current[index] = el;
            }}
            muted
            playsInline
            loop={false}
            onEnded={index === currentHeroVideoIndex ? handleHeroVideoEnded : undefined}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
            style={{
              opacity: index === currentHeroVideoIndex ? 1 : 0,
              zIndex: index === currentHeroVideoIndex ? 1 : 0,
            }}
          >
            <source src={video.src} type="video/webm" />
            <source src={video.fallback} type="video/mp4" />
          </video>
        ))}

        <div className="absolute inset-0 bg-black/40 z-[2]" />

        <div className="relative z-10 px-4 text-center text-white flex flex-col items-center">
          <h1
            ref={heroTitleRef}
            className="mb-4 text-5xl font-bold md:text-7xl will-change-transform"
          >
            <span className="block md:inline">AI-Driven</span>
            <span className="hidden md:inline"> </span>
            <span className="block md:inline">Visual</span>
            <span className="hidden md:inline"> </span>
            <span className="block md:inline">Experiments</span>
          </h1>
          <p
            ref={heroSubtitleRef}
            className="text-xl md:text-3xl will-change-transform"
          >
            <span className="block md:inline">Generative AI workflows</span>
            <span className="hidden md:inline"> </span>
            <span className="block md:inline">for cinematic visuals</span>
          </p>
          
            {/* 비디오 플레이리스트 네비게이션 – 텍스트 아래 100px */}
            <div className="flex mt-[44px] md:hidden" style={{ gap: '12px' }}>
              {HERO_VIDEOS.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToHeroVideo(index)}
                  className="transition-all duration-300 "
                  style={{
                    width: '55px',
                    height: '3px',
                    backgroundColor: index === currentHeroVideoIndex ? '#ffffff' : 'rgba(255, 255, 255, 0.5)',
                  }}
                  aria-label={`Play video ${index + 1}`}
                />
              ))}
            </div>
          </div>

            {/* 데스크탑용 네비게이션 바 - 화살표 위 40px */}
            <div 
              className="hidden md:flex absolute left-1/2 -translate-x-1/2 bottom-[120px] z-20" 
              style={{ gap: '12px' }}
            >
              {HERO_VIDEOS.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToHeroVideo(index)}
                  className="transition-all duration-300 rounded-sm"
                  style={{
                    width: '55px',
                    height: '3px',
                    backgroundColor: index === currentHeroVideoIndex ? '#ffffff' : 'rgba(255, 255, 255, 0.5)',
                  }}
                  aria-label={`Play video ${index + 1}`}
                />
              ))}
            </div>
            {/* 아래로 화살표 누르면 이동 */}
            <button
              onClick={() => {
                const nextSection = document.getElementById('video2');
                if (nextSection) {
                  nextSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  setCurrentIndex(1);
                }
              }}
              className="absolute left-1/2 -translate-x-1/2 bottom-[45px] text-white z-10 cursor-pointer"
              aria-label="Scroll to next section"
            >
              <img
                src="/arrow-down.png"
                alt="scroll down"
                className="h-6 w-6 animate-bounce"
              />
            </button>
            
        {/* 좌측 화살표 - 모바일 */}
        {/* <button
          onClick={() => goToHeroVideo((currentHeroVideoIndex - 1 + HERO_VIDEOS.length) % HERO_VIDEOS.length)}
          className="flex md:hidden absolute top-1/2 -translate-y-1/2 z-20 transition-opacity duration-300 hover:opacity-100"
          style={{ 
            left: '0px',
            opacity: 0.4,
            width: '80px',
            height: '80px',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}
          aria-label="Previous video"
        >
          <svg
            width="80"
            height="80"
            viewBox="0 0 19 30"
            fill="none"
            stroke="white"
            strokeWidth="1"
          >
            <polyline points="12 5 2 15 12 25" />
          </svg>
        </button> */}

        {/* 좌측 화살표 - 데스크탑 */}
        <button
          onClick={() => goToHeroVideo((currentHeroVideoIndex - 1 + HERO_VIDEOS.length) % HERO_VIDEOS.length)}
          className="group hidden md:flex absolute top-1/2 -translate-y-1/2 z-20 transition-all duration-300"
          style={{ 
            left: '0px',
            width: '120px',
            height: '200px',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}
          aria-label="Previous video"
        >
          {/* 반원 그라디언트 배경 */}
          <div 
            className="absolute opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{
              width: '200px',
              height: '200px',
              left: '-40px',
              top: '50%',
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(0,0,0,0.4) 0%, transparent 70%)',
              filter: 'blur(20px)',
            }}
          />
          {/* 화살표 */}
          <svg
            className="relative z-10 opacity-60 group-hover:opacity-100 transition-opacity duration-300"
            width="80"
            height="80"
            viewBox="0 0 30 30"
            fill="none"
            stroke="white"
            strokeWidth="1"
          >
            <polyline points="20 5 10 15 20 25" />
          </svg>
        </button>

        {/* 우측 화살표 - 모바일 */}
        {/* <button
          onClick={() => goToHeroVideo((currentHeroVideoIndex + 1) % HERO_VIDEOS.length)}
          className="flex md:hidden absolute top-1/2 -translate-y-1/2 z-20 transition-opacity duration-300 hover:opacity-100"
          style={{
            right: '0px',
            opacity: 0.4,
            width: '80px',
            height: '80px',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
          aria-label="Next video"
        >
          <svg
            width="80"
            height="80"
            viewBox="0 0 22 30"
            fill="none"
            stroke="white"
            strokeWidth="1"
          >
            <polyline points="10 5 20 15 10 25" />
          </svg>
        </button> */}

        {/* 우측 화살표 - 데스크탑 */}
        <button
          onClick={() => goToHeroVideo((currentHeroVideoIndex + 1) % HERO_VIDEOS.length)}
          className="group hidden md:flex absolute top-1/2 -translate-y-1/2 z-20 transition-all duration-300"
          style={{
            right: '0px',
            width: '120px',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
          aria-label="Next video"
        >
          {/* 반원 그라디언트 배경 */}
          <div 
  className="absolute opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
  style={{
    width: '200px',
    height: '200px',
    left: '-40px',
    top: '50%',
    transform: 'translateY(-50%)',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(0,0,0,0.4) 0%, transparent 70%)',
    filter: 'blur(20px)',
  }}
/>
          {/* 화살표 */}
          <svg
            className="relative z-10 opacity-60 group-hover:opacity-100 transition-opacity duration-300"
            width="80"
            height="80"
            viewBox="0 0 30 30"
            fill="none"
            stroke="white"
            strokeWidth="1"
          >
            <polyline points="10 5 20 15 10 25" />
          </svg>
        </button>
      </section>

      {/* 2. 두번째 영상 섹션 */}
      <section
        id="video2"
        ref={(el) => {
          sectionsRef.current.video2 = el;
        }}
        className="relative flex h-screen items-center justify-center overflow-hidden bg-black"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        >
          <source src="/2nd-video.webm" type="video/webm" />
          <source src="/2nd-video.mp4" type="video/mp4" />
        </video>

        <div className="relative z-10 px-4 text-center text-white">
          <h2 className="mb-4 text-4xl font-bold md:text-6xl">
            Creating Motion from Stillness
          </h2>
          <p className="mx-auto max-w-3xl text-lg md:text-xl">
            정적인 이미지에 생명을 불어넣는 AI 워크플로우
          </p>
        </div>
      </section>

      {/* 3. 이미지 갤러리 섹션 – 화면 전체를 8장 이미지로 채움 */}
      <section
        id="gallery"
        ref={(el) => {
          sectionsRef.current.gallery = el;
        }}
        className="relative h-screen overflow-hidden bg-black"
      >
        <div className="grid h-full w-full grid-cols-2 grid-rows-4 md:grid-cols-4 md:grid-rows-2">
          {[
            "/ai_img01.webm",
            "/ai_img02.webm",
            "/ai_img03.webm",
            "/ai_img04.webm",
            "/ai_img05.webm",
            "/ai_img06.webm",
            "/ai_img07.webm",
            "/ai_img08.webm",
          ].map((src, index) => {
            const isVideo = src.endsWith('.webm') || src.endsWith('.mp4');
            
            return (
              <div key={index} className="relative overflow-hidden">
                {isVideo ? (
                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-110"
                  >
                    <source src={src} type="video/webm" />
                  </video>
                ) : (
                  <img
                    src={src}
                    alt={`AI Gallery ${index + 1}`}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-110"
                    loading="lazy"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 설명 섹션 (Pipeline) - 모바일: 좌측만 / 데스크탑: 2컬럼 */}
      <section
        id="about"
        ref={(el) => {
          sectionsRef.current.about = el;
        }}
        className="flex flex-col h-screen overflow-hidden bg-gray-50"
      >
        {/* 상단 큰 텍스트 */}
        <div className="flex-shrink-0 w-full px-4 md:px-10 pt-0 pb-2 md:pb-3">
          {/* 모바일용 2줄 */}
          <h2
            className="leading-tight text-black md:hidden"
            style={{
              fontWeight: 900,
              letterSpacing: "-0.04em",
              marginTop: 0,
              paddingTop: 0,
            }}
          >
            <span style={{ fontSize: "16.5vw", display: "block", lineHeight: "0.8" }}>How I Work</span>
            <span style={{ fontSize: "16.5vw", display: "block", lineHeight: "1.0" }}>with AI</span>
          </h2>
          
          {/* 데스크탑용 1줄 */}
          <h2
            ref={aboutTitleRef}
            className="leading-none text-black hidden md:block will-change-transform"
            style={{
              fontWeight: 900,
              fontSize: "clamp(80px, 11.7vw, 200px)",
              letterSpacing: "-0.04em",
              whiteSpace: "nowrap",
              marginTop: 0,
              paddingTop: 0,
            }}
          >
            How I Work with AI
          </h2>
        </div>

        {/* 본문 영역 - 하단 이미지 제외한 남은 공간 */}
        <div className="flex-1 min-h-0 overflow-hidden mx-auto w-full max-w-[1920px] px-0 md:px-6 lg:px-8 about-content-area">
          {/* 모바일: 1컬럼 / 데스크탑: 2컬럼 그리드 */}
          <div className="h-full md:grid md:grid-cols-2 md:gap-8 lg:gap-12">
            
            {/* 좌측 컬럼 */}
            <div
              className="hidden md:flex flex-col h-full pb-6 animate-slide-right"
            >
              {/* 텍스트 영역 - 동적 line-clamp */}
              <div 
                ref={leftTextContainerRef}
                className="flex-1 min-h-0 overflow-hidden left-text-container"
              >
                <p className="text-base md:text-lg lg:text-xl leading-relaxed text-gray-700 left-text-clamp" >
                  구조를 설계하고 이미지 일관성과 통제력 확보를 선행해야만 안정적인 AI 결과물을 만들어 낼 수 있습니다.
                  챗GPT로 스토리라인과 장면의 맥락을 정의하고 전체 내러티브를 설계합니다. 
                  이 과정에서 프롬프트는 단순히 결과를 요청하는 문장이 아닌, AI에게 장면의 의도를 이해시키는 연출 언어가 되어야 합니다.
                  스토리라인이 정리되면 각 장면은 분해하여 스토리보드 단위로 관리해 영상 생성 과정에서 발생하는 방향성 이탈과 어색함을 최소화합니다.
                  인물이나 캐릭터는 일관성을 위해 전, 후, 좌, 우, 전신, 반신 등 AI가 추론하기 어려운 장면이 나오지 않도록 충분한 데이터를 생성합니다.
                  이 방식은 영상작업시 형태 붕괴와 불필요한 변형을 줄이게 되며 추후 수정, 보완시에 높은 유연성을 발휘합니다. 
                  각 장면들은 스토리라인에 맞게 영상화 하고 프리미어에서 컷 전환, 타이밍, 리듬조정을 거쳐 하나의 시퀀스로 재구성 후 톤에 맞는 배경음을 찾아 최종 정리합니다.
                  이 과정은 AI의 불확실성을 관리할 수 있어 디자이너가 의도한 바를 관철시키는 중요한 시스템 역할을 합니다.
                </p>
              </div>

              {/* 툴 리스트 - 고정, 텍스트 아래 24px 간격 */}
              <div className="flex-shrink-0 mt-6">
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const allTools = ["ComfyUI", "ChatGPT", "Claude", "Veo3.1", "ImageFX", "NanoBanana2","Kling", "Grok", "Runway", "Hailuo", "Leonardo", "Gemini", "Midjourney", "Higgsfield"];
                    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
                    const isTablet = typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1200;
                    
                    let visibleCount = allTools.length; // 기본: 전체
                    if (isMobile) visibleCount = 8;
                    if (isTablet) visibleCount = 10;
                    
                    const visibleTools = allTools.slice(0, visibleCount);
                    const remainingCount = allTools.length - visibleCount;
                    
                    return (
                      <>
                        {visibleTools.map((tool) => (
                          <span
                            key={tool}
                            className="inline-flex items-center px-3 py-1 md:px-4 md:py-1.5 text-sm md:text-base lg:text-lg"
                            style={{
                              borderRadius: "999px",
                              border: "1px solid #999999",
                              color: "#7f7f7f",
                            }}
                          >
                            {tool}
                          </span>
                        ))}
                        {remainingCount > 0 && (
                          <span
                            className="inline-flex items-center px-3 py-1 md:px-4 md:py-1.5 text-sm md:text-base lg:text-lg"
                            style={{
                              borderRadius: "999px",
                              border: "1px dashed #999999",
                              color: "#7f7f7f", opacity: 0.5,
                            }}
                          >
                            +{remainingCount}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* 하단 여백 - 모바일: 24px 고정 / 데스크탑: 남는 공간 채움 */}
              <div className="flex-shrink-0 h-6 md:flex-1 md:min-h-[40px] md:max-h-[100px]"></div>
            </div>

            {/* 우측: Prompt 텍스트 - 모바일에서 숨김 */}
            <div
              className="hidden md:flex flex-col h-full pb-6 animate-slide-right"
            >
              <h3 className="mb-3 md:mb-4 text-base md:text-lg lg:text-xl font-semibold text-gray-900 flex-shrink-0">
                Ex Prompt
              </h3>
              {/* 우측 텍스트 영역 - 동적 line-clamp */}
              <div 
                ref={rightTextContainerRef}
                className="flex-1 min-h-0 overflow-hidden"
              >
                <p className="text-base md:text-lg lg:text-xl leading-relaxed text-gray-700 right-text-clamp">
                  Start exactly from the first face image. Hold the face shot still for
                  about 3 seconds. No movement except subtle breathing and blinking. After
                  3 seconds, perform a fast snap zoom-out to match the second full-body
                  image. The zoom-out must be quick and clean, happening almost instantly.
                  Once the full-body frame is revealed, the character runs forward at a
                  faster speed with strong momentum. His cape and hair flutter intensely
                  with the wind. Allied characters behind him also run faster to keep up.
                  As he runs uphill through short grass, the grass must react to his steps
                  with visible compression and movement for depth. The sky should move
                  slowly with drifting red clouds to avoid a static background. All
                  weapons, armor, outfit, and proportions must remain identical from start
                  to end. No weapon changes, no morphing, no disappearing limbs. Light
                  battlefield atmosphere only: soft smoke, small sparks, a few embers. No
                  large explosions. Camera timing: 3 seconds hold on the face → fast snap
                  zoom-out → full-body running sequence. etc.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 하단 이미지 - 고정 */}
        <div className="flex-shrink-0 w-full">
          <img
            src="/fullshot.jpg"
            alt="AI visual experiment"
            className="w-full object-cover about-bottom-image"
            style={{ height: "clamp(100px, 16vh, 280px)" }}
          />
        </div>
      </section>

      {/* 5. 컨택트 섹션 */}
      <section
        id="contact"
        ref={(el) => {
          sectionsRef.current.contact = el;
        }}
        className="relative flex h-screen w-full flex-col overflow-hidden bg-white"
      >
        {/* 중앙 번호 + 이메일 */}
        <div className="relative flex flex-1 items-center justify-center px-4 md:px-10">
          {/* 배경 전화번호 */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              ref={contactPhoneRef}
              className="will-change-transform"
            >
              <p
                className="font-black text-center leading-tight md:leading-none text-[32vw] sm:text-[19vw] md:text-[16vw] lg:text-[14vw]"
                style={{
                  fontFamily: "Pretendard, sans-serif",
                  fontWeight: 900,
                  color: "#f5f5f5",
                  lineHeight: "0.9"
                }}
              >
                <span className="block md:inline">010</span>
                <span className="hidden md:inline">.</span>
                <span className="block md:inline">9361</span>
                <span className="hidden md:inline">.</span>
                <span className="block md:inline">6706</span>
              </p>
            </div>
          </div>

          {/* 전면 Instagram */}
          <a 
            ref={contactEmailRef}
            href="https://instagram.com/no1ai.studio"
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 text-center hover:opacity-80 transition-opacity duration-300 will-change-transform"
          >
            <div className="flex items-center justify-center gap-3">
              {/* Instagram 아이콘 */}
              <img
                src="/insta.svg"
                alt="Instagram"
                width="64"
                height="64"
                style={{ objectFit: 'contain' }}
              />

              {/* Instagram 주소 */}
              <span 
                className="text-4xl font-bold md:text-5xl lg:text-6xl"
                style={{ color: "#542718" }}
              >
                no1ai.studio
              </span>
            </div>
          </a>
        </div>

        {/* 하단 푸터 */}
        <div
          className="flex h-[80px] items-center justify-center px-8"
          style={{ backgroundColor: "#272727" }}
        >
          <p className="text-center text-sm" style={{ color: "#666" }}>
            © Copyright 2025 JoonHyungKim All rights reserved.
          </p>
        </div>
      </section>
    </>
  );
}