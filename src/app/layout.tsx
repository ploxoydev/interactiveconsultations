import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from './providers';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'АЛЬФА | Инвестиционный навигатор — Курсы, Скринер, Опционы и Журнал',
  description:
    'Интерактивная платформа для обучения инвестициям и трейдингу: бесплатный курс по теханализу (8 модулей), живые графики TradingView, опционные цепочки Cboe, трекер портфеля и торговый журнал.',
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: 'АЛЬФА · Инвестиционный навигатор',
    title: 'АЛЬФА | Инвестиционный навигатор',
    description:
      'Бесплатный практикум теханализа (8 модулей и тренажёр), живой скринер Yahoo Finance, TradingView, опционы и торговый журнал.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'АЛЬФА | Инвестиционный навигатор',
    description:
      'Бесплатный практикум теханализа, живые графики, опционные цепочки и трекер портфеля.',
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('alpha-theme');
    var root = document.documentElement;
    if (t === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="bg-surface-0 text-text-primary antialiased font-sans min-h-screen transition-colors duration-150">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
