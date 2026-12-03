import { createContext, useContext } from 'react';

// The theme: dark unless the visitor switches to light
export const ThemeContext = createContext({ darkTheme: true, toggleTheme: () => {} });

export const useDarkTheme = () => useContext(ThemeContext).darkTheme;

// One switch for everything that moves: the reader's reduced-motion setting sets its starting
// value, and the pause button flips it
export const MotionContext = createContext({ motionOn: true, toggleMotion: () => {} });

export const useMotionOn = () => useContext(MotionContext).motionOn;

// Whether the page came through the dust: its opening, or the way from the other page. Its own
// entrances do not play then (site.css), so there is no end of them to wait for
export const CameThroughDustContext = createContext(false);

export const prefersReducedMotion =() => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
