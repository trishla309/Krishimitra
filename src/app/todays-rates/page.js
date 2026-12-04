import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MandiPriceTable from '@/components/mandi/MandiPriceTable';
import { queryMandiPrices } from '@/services/mandiService';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Today's Mandi Rates | KrishiMitra",
  description: 'Live daily APMC mandi crop rates across India.',
};

export default async function PublicTodaysRatesPage() {
  const initialData = await queryMandiPrices({
    page: 1,
    limit: 20,
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F3E8] text-[#1F2A20]">
      <Navbar theme="light" />
      <MandiPriceTable initialData={initialData} />
      <Footer />
    </div>
  );
}
