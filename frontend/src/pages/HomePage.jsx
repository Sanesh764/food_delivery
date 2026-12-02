import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPizzas } from '../api/pizzaApi.js';
import Footer from '../components/storefront/Footer.jsx';
import HeroSection from '../components/storefront/HeroSection.jsx';
import MenuSection from '../components/storefront/MenuSection.jsx';
import Navbar from '../components/storefront/Navbar.jsx';
import StorySection from '../components/storefront/StorySection.jsx';

export default function HomePage() {
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    fetchPizzas({ signal: controller.signal })
      .then((data) => {
        setPizzas(data);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }
        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Could not reach the kitchen menu. Please try again.';
        setError(message);
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const handleRetry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPizzas();
      setPizzas(data);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Could not reach the kitchen menu. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const heroPizza = useMemo(() => {
    return pizzas.find((p) => p.isAvailable !== false) || pizzas[0] || null;
  }, [pizzas]);

  return (
    <div className="min-h-screen bg-[var(--color-parchment)] text-[var(--color-ink)]">
      <Navbar />
      <main>
        <HeroSection featuredPizza={heroPizza} />
        <MenuSection
          pizzas={pizzas}
          loading={loading}
          error={error}
          onRetry={handleRetry}
        />
        <StorySection />
      </main>
      <Footer />
    </div>
  );
}
