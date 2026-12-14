import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const MediQuickAILogo = ({ size = 76, isThinking = false, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Natural periodic eye blink
  useEffect(() => {
    const interval = setInterval(() => {
      setIsBlinking(true);
      const t = setTimeout(() => setIsBlinking(false), 160);
      return () => clearTimeout(t);
    }, 3400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle soft Royal Blue & Sky Cyan ambient glow when hovered or thinking */}
      <motion.div
        className="absolute inset-1 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.42) 0%, rgba(0,87,255,0.22) 55%, transparent 75%)',
          filter: 'blur(7px)',
        }}
        animate={{
          opacity: isThinking || isHovered ? [0.65, 1, 0.65] : [0.3, 0.55, 0.3],
          scale: isThinking ? [0.95, 1.14, 0.95] : [0.96, 1.05, 0.96],
        }}
        transition={{
          duration: isThinking ? 1.1 : 2.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <svg
        viewBox="0 0 120 128"
        width={size}
        height={size}
        className="relative z-10 overflow-visible drop-shadow-[0_8px_16px_rgba(0,87,255,0.28)]"
        aria-hidden="true"
      >
        <defs>
          {/* Glossy Royal Blue & Cyan 3D Shell Gradient */}
          <linearGradient id={`bodyGrad-${uid}`} x1="15%" y1="5%" x2="88%" y2="95%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="35%" stopColor="#2563EB" />
            <stop offset="75%" stopColor="#0057FF" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>

          {/* Cyan Accent Gradient for Neck, Top Cap & Ear Pods */}
          <linearGradient id={`silverGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>

          {/* Deep Midnight Blue Visor Screen */}
          <radialGradient id={`visorGrad-${uid}`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#0A254D" />
            <stop offset="65%" stopColor="#05142B" />
            <stop offset="100%" stopColor="#020917" />
          </radialGradient>

          {/* Glowing Sky-Blue Face Features */}
          <filter id={`cyanGlow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Ground Hover Shadow */}
          <radialGradient id={`shadowGrad-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0057FF" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#1E3A8A" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground Hover Shadow (shrinks slightly as robot floats up) */}
        <motion.ellipse
          cx="60"
          cy="118"
          rx="18"
          ry="4.2"
          fill={`url(#shadowGrad-${uid})`}
          animate={{
            rx: isThinking ? [16, 13, 16] : [19, 14.5, 19],
            opacity: [0.85, 0.5, 0.85],
          }}
          transition={{
            duration: isThinking ? 1.4 : 2.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Floating Robot Group */}
        <motion.g
          animate={{
            y: isThinking ? [0, -6, 0] : [0, -5, 0],
          }}
          transition={{
            duration: isThinking ? 1.4 : 2.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {/* Left Arm (gentle sway) */}
          <motion.g
            style={{ transformOrigin: '36px 66px' }}
            animate={{
              rotate: isHovered ? [0, -10, 4, 0] : [0, 5, 0, -4, 0],
            }}
            transition={{
              duration: isHovered ? 0.9 : 3.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <path
              d="M 37 64 C 30 65, 22 76, 20 86 C 18.5 92, 24.5 95, 28 90 C 31.5 84, 34.5 76, 38 71 Z"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#38BDF8"
              strokeWidth="0.7"
            />
          </motion.g>

          {/* Right Arm (friendly wave on hover or periodic gentle wave) */}
          <motion.g
            style={{ transformOrigin: '84px 66px' }}
            animate={
              isHovered
                ? { rotate: [0, -28, -12, -28, 0] }
                : isThinking
                ? { rotate: [0, -12, 0] }
                : { rotate: [0, -5, 0, 4, 0] }
            }
            transition={{
              duration: isHovered ? 0.95 : isThinking ? 1.2 : 3.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <path
              d="M 83 64 C 90 65, 98 76, 100 86 C 101.5 92, 95.5 95, 92 90 C 88.5 84, 85.5 76, 82 71 Z"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#38BDF8"
              strokeWidth="0.7"
            />
          </motion.g>

          {/* Torso */}
          <path
            d="M 42 62 C 42 57, 78 57, 78 62 C 83 70, 82 88, 72 98 C 66 104, 54 104, 48 98 C 38 88, 37 70, 42 62 Z"
            fill={`url(#bodyGrad-${uid})`}
            stroke="#38BDF8"
            strokeWidth="0.7"
          />

          {/* Torso Gloss Highlight */}
          <ellipse
            cx="49"
            cy="72"
            rx="4.2"
            ry="7.5"
            transform="rotate(-20 49 72)"
            fill="#BAE6FD"
            opacity="0.55"
          />

          {/* Torso Lower Panel Seam */}
          <path
            d="M 41 85 H 51 L 53 88.5 H 67 L 69 85 H 79"
            fill="none"
            stroke="#7DD3FC"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Neck */}
          <rect
            x="51"
            y="53"
            width="18"
            height="9"
            rx="4"
            fill={`url(#silverGrad-${uid})`}
          />

          {/* Head Group (subtle playful tilt) */}
          <motion.g
            style={{ transformOrigin: '60px 52px' }}
            animate={{
              rotate: isThinking ? [-3, 3, -3] : isHovered ? [0, -3, 3, 0] : [-1.5, 1.5, -1.5],
            }}
            transition={{
              duration: isThinking ? 1.5 : isHovered ? 0.9 : 4.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {/* Top Cap */}
            <rect
              x="47"
              y="13"
              width="26"
              height="9"
              rx="4.5"
              fill={`url(#silverGrad-${uid})`}
            />

            {/* Left & Right Ear Pods */}
            <rect
              x="25"
              y="28"
              width="9"
              height="19"
              rx="4.5"
              fill={`url(#silverGrad-${uid})`}
            />
            <rect
              x="86"
              y="28"
              width="9"
              height="19"
              rx="4.5"
              fill={`url(#silverGrad-${uid})`}
            />

            {/* Outer Helmet / Head Shell */}
            <rect
              x="31"
              y="18"
              width="58"
              height="40"
              rx="18"
              fill={`url(#bodyGrad-${uid})`}
              stroke="#38BDF8"
              strokeWidth="0.7"
            />

            {/* Head Top-Left Glossy Reflection */}
            <path
              d="M 38 26 C 40 22, 46 20.5, 53 20.5"
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Dark Visor Face Screen */}
            <rect
              x="36"
              y="23"
              width="48"
              height="30"
              rx="13"
              fill={`url(#visorGrad-${uid})`}
              stroke="#38BDF8"
              strokeWidth="0.9"
              strokeOpacity="0.55"
            />

            {/* Facial Expressions */}
            {isThinking ? (
              /* Thinking Mode: 3 glowing pulsing sky-blue dots inside visor */
              <g filter={`url(#cyanGlow-${uid})`}>
                {[49, 60, 71].map((cx, i) => (
                  <motion.circle
                    key={cx}
                    cx={cx}
                    cy="38"
                    r="2.8"
                    fill="#38BDF8"
                    animate={{
                      cy: [38, 34.5, 38],
                      opacity: [0.5, 1, 0.5],
                    }}
                    transition={{
                      duration: 0.75,
                      repeat: Infinity,
                      delay: i * 0.16,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </g>
            ) : (
              /* Happy Glowing Sky-Blue Eyes + Smile */
              <g filter={`url(#cyanGlow-${uid})`}>
                {/* Left Eye */}
                <motion.path
                  d="M 45.5 36.5 C 45.5 32.2, 52.5 32.2, 52.5 36.5 C 50.8 35.6, 47.2 35.6, 45.5 36.5 Z"
                  fill="#38BDF8"
                  style={{ transformOrigin: '49px 35px' }}
                  animate={{ scaleY: isBlinking ? 0.15 : 1 }}
                  transition={{ duration: 0.1 }}
                />

                {/* Right Eye */}
                <motion.path
                  d="M 67.5 36.5 C 67.5 32.2, 74.5 32.2, 74.5 36.5 C 72.8 35.6, 69.2 35.6, 67.5 36.5 Z"
                  fill="#38BDF8"
                  style={{ transformOrigin: '71px 35px' }}
                  animate={{ scaleY: isBlinking ? 0.15 : 1 }}
                  transition={{ duration: 0.1 }}
                />

                {/* Cute Happy D-Smile */}
                <path
                  d="M 55.5 41.5 H 64.5 C 64.5 45.8, 55.5 45.8, 55.5 41.5 Z"
                  fill="#7DD3FC"
                />
              </g>
            )}
          </motion.g>
        </motion.g>
      </svg>
    </div>
  );
};

export default MediQuickAILogo;
