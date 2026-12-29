'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import styles from './book-showcase.module.css';

const ROTATION_MS = 20_000;
const FADE_OUT = 1.2;
const FADE_IN = 1.6;

// Static excerpts from the Mindora sample catalog. The signed-out page needs no catalog access.
const books = [
  {
    title: 'The Focused Mind',
    author: 'Elena Marsh',
    cover: '/covers/the-focused-mind.png',
    quote: 'A focused session begins before the first minute of work.'
  },
  {
    title: 'Speak with Clarity',
    author: 'Sofia Alvarez',
    cover: '/covers/speak-with-clarity.png',
    quote: 'Decide which question each audience must answer before choosing your examples.'
  },
  {
    title: 'Learn How to Learn',
    author: 'Tomás Rivera',
    cover: '/covers/learn-how-to-learn.png',
    quote: 'A plain-language explanation makes vague links easier to hear.'
  },
  {
    title: 'Lead Without Title',
    author: 'Grace Whitfield',
    cover: '/covers/lead-without-title.png',
    quote: 'The response to the first person who reports a mistake shapes the next conversation.'
  }
];

export function BookShowcase() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(!preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % books.length), ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <aside
      aria-label='Featured books'
      aria-roledescription='carousel'
      className='bg-sidebar flex min-w-0 items-center justify-center border-t px-6 py-6 sm:px-10 lg:border-t-0 lg:border-l lg:py-10'
    >
      <div className='grid w-full max-w-lg' aria-live={playing ? 'off' : 'polite'}>
        {/* Keep the tallest quote in the grid and fade it out before the next one appears. */}
        {books.map(({ title, author, cover, quote }, i) => (
          <motion.figure
            key={title}
            aria-hidden={i !== index}
            initial={false}
            animate={{ opacity: i === index ? 1 : 0 }}
            transition={{
              ease: 'easeInOut',
              duration: i === index ? FADE_IN : FADE_OUT,
              delay: i === index ? FADE_OUT : 0
            }}
            className='col-start-1 row-start-1 flex items-center gap-5 aria-hidden:pointer-events-none lg:flex-col lg:gap-12 lg:text-center'
          >
            <div className={styles.cover}>
              <Image
                src={cover}
                alt={title}
                width={360}
                height={464}
                loading={i === 0 ? 'eager' : 'lazy'}
                unoptimized
              />
            </div>
            <figcaption className='space-y-3 lg:space-y-5'>
              <blockquote className='font-serif text-lg leading-snug text-balance italic sm:text-xl lg:text-[clamp(1.5rem,2.1vw,2rem)]'>
                “{quote}”
              </blockquote>
              <p className='text-muted-foreground text-xs font-medium sm:text-sm'>{author}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </aside>
  );
}
