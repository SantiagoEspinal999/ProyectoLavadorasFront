import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Services from '../components/Services';
import HowItWorks from '../components/HowItWorks';
import Reviews from '../components/Reviews';
import About from '../components/About';
import Coverage from '../components/Coverage';
import FAQ from '../components/FAQ';
import BookingForm from '../components/BookingForm';
import Footer from '../components/Footer';
import WhatsAppButton from '../components/WhatsAppButton';
import Modal from '../components/Modal';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { services as fallbackServices } from '../data/data';
import { getServicios } from '../services/servicioService';
import { resolveServicesForLanding, enrichCatalogItem } from '../utils/serviceHelpers';

export default function LandingPage() {
  const [openModalId, setOpenModalId] = useState(null);
  const [preselectedService, setPreselectedService] = useState(null);
  const [services, setServices] = useState(() =>
    fallbackServices.map((s, i) => enrichCatalogItem(s, i))
  );

  useScrollReveal([services.length]);

  useEffect(() => {
    const fetchServicios = async () => {
      try {
        const res = await getServicios();
        console.log('[API] GET /servicios →', res);
        const lista = Array.isArray(res) ? res : [];
        setServices(resolveServicesForLanding(lista, fallbackServices));
      } catch (error) {
        console.error('Error al cargar servicios (¿backend en :8080?):', error);
        setServices(fallbackServices);
      }
    };
    fetchServicios();
  }, []);

  const handleOpenModal = (id) => setOpenModalId(id);
  const handleCloseModal = () => setOpenModalId(null);

  const handleBookFromModal = (service) => {
    const slug = service.slug || `s-${service.idServicio ?? service.id}`;
    console.log('[Reserva] preseleccionar desde modal:', service.title, '→', slug);
    setPreselectedService(slug);
  };

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Services onOpenModal={handleOpenModal} services={services} />
        <HowItWorks />
        <Reviews />
        <About />
        <Coverage />
        <FAQ />
        <BookingForm
          catalogo={services}
          preselectedService={preselectedService}
          onPreselectedConsumed={() => setPreselectedService(null)}
        />
      </main>
      <Footer />
      <WhatsAppButton />
      <Modal
        serviceId={openModalId}
        onClose={handleCloseModal}
        onBook={handleBookFromModal}
        services={services}
      />
    </>
  );
}
