import React from 'react';
import { motion } from 'framer-motion';

const BrandLoader = ({ message = 'Loading MediQuick...', fullScreen = true }) => {
  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-[10000]' : 'min-h-[60vh] w-full'
      } flex items-center justify-center bg-gradient-to-b from-white via-white to-sky-50 px-4 select-none`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.03 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="flex flex-col items-center text-center"
      >
        {/* Spinning Blue Ring + MediQuick Logo */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-sky-400/20 blur-xl animate-pulse" />
          <motion.div
            className="absolute inset-0 rounded-full border-[3px] border-blue-100 border-t-[#0057FF] border-r-sky-400"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="w-[74px] h-[74px] rounded-full bg-white shadow-lg shadow-blue-500/15 flex items-center justify-center border border-slate-100"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <img
              src="/logo_icon.png"
              alt="MediQuick Logo"
              className="w-11 h-11 object-contain"
            />
          </motion.div>
        </div>

        {/* Website Name */}
        <h1 className="mt-5 text-2xl sm:text-3xl font-black tracking-[0.1em] uppercase text-slate-900">
          MEDI<span className="text-[#0057FF]">QUICK</span>
        </h1>
        <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
          10-Minute Pharmacy &amp; Health Delivery
        </p>

        {/* Animated Progress Bar */}
        <div className="mt-5 w-44 h-1.5 rounded-full bg-blue-100 overflow-hidden">
          <motion.div
            className="h-full w-20 rounded-full bg-gradient-to-r from-[#0057FF] to-sky-400"
            animate={{ x: [-80, 180] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        {message && (
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
            {message}
          </p>
        )}
      </motion.div>
    </div>
  );
};

export default BrandLoader;
