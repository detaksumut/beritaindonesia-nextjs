import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TradingTerminalWidget from '@/components/TradingTerminalWidget';
import { getCategories } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Platform Trader Live — Grafik & Analisis Pasar',
  description: 'Grafik harga pasar global live (XAUUSD, BTCUSD, EURUSD, WTI, IHSG) dengan analisis multi-timeframe.',
};

export default async function PlatformTraderPage() {
  const categories = await getCategories();

  return (
    <>
      <Header categories={categories} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <TradingTerminalWidget />
      </main>
      <Footer categories={categories} />
    </>
  );
}
