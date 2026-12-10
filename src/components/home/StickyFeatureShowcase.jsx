'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';

// Framer Motion variants: masked upward slide inside an overflow-hidden wrapper
const maskedLineVariants = {
  hidden: { y: '100%', opacity: 0 },
  visible: {
    y: '0%',
    opacity: 1,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function StickyFeatureShowcase({
  features = [],
  activeIndex = null,
}) {
  if (!features || features.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {features.map((item, idx) => {
        const isHighlighted = activeIndex === idx;
        const cardDelay = idx * 0.1;

        // delayChildren waits for the card photo to reveal before staggering text lines (staggerChildren)
        const overlayContainerVariants = {
          hidden: {},
          visible: {
            transition: {
              delayChildren: 0.25 + cardDelay,
              staggerChildren: 0.12,
            },
          },
        };

        return (
          <div
            key={item.step || item.title}
            className={`relative h-[340px] rounded-2xl overflow-hidden shadow-md border transition-all duration-300 group bg-[#0B1F13] ${
              isHighlighted
                ? 'border-[#B8E93E] ring-2 ring-[#B8E93E]/70 shadow-[0_14px_34px_rgba(184,233,62,0.25)]'
                : 'border-[#112D1C]/10 hover:border-[#B8E93E]'
            }`}
          >
            {/* Step 1: Image Reveal (whileInView triggers once when 25% of card enters viewport) */}
            <motion.div
              initial={{ opacity: 0, scale: 1.08 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.5,
                delay: cardDelay,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-0 will-change-transform"
            >
              <Image
                src={item.image}
                alt={item.alt || item.title}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0B1F13]/95 via-[#0B1F13]/45 to-transparent pointer-events-none"
                aria-hidden="true"
              />
            </motion.div>

            {/* Step 2: Staggered Masked Line-by-Line Text Reveal */}
            <motion.div
              variants={overlayContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="relative z-10 h-full flex flex-col justify-between p-5"
            >
              {/* Line 1: Top Pill Badge */}
              <div className="overflow-hidden">
                <motion.div variants={maskedLineVariants}>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#112D1C]/85 backdrop-blur-md border border-[#B8E93E]/40 text-[#B8E93E] text-[11px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B8E93E]" />
                    {item.badge}
                  </span>
                </motion.div>
              </div>

              {/* Lines 2–4: Heading, One-Liner, Explore Link */}
              <div className="space-y-2">
                <div className="overflow-hidden">
                  <motion.h3
                    variants={maskedLineVariants}
                    className="text-lg font-extrabold text-white tracking-tight leading-snug"
                  >
                    {item.title}
                  </motion.h3>
                </div>

                <div className="overflow-hidden">
                  <motion.p
                    variants={maskedLineVariants}
                    className="text-xs text-white/80 leading-relaxed line-clamp-3"
                  >
                    {item.description}
                  </motion.p>
                </div>

                <div className="overflow-hidden pt-1">
                  <motion.div variants={maskedLineVariants}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B8E93E] hover:text-[#d0f56c] transition-colors"
                    >
                      <span>Explore</span>
                      <span className="transition-transform duration-200 group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
