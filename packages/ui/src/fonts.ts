import { Chivo_Mono, Hanken_Grotesk, Literata } from "next/font/google";

const literata = Literata({ subsets: ["latin"], weight: "600", variable: "--font-literata" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const chivo = Chivo_Mono({ subsets: ["latin"], variable: "--font-chivo" });

/** Put this on <html>: styles.css reads the three font variables. */
export const fonts = `${literata.variable} ${hanken.variable} ${chivo.variable}`;
