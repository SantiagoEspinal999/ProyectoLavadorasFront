import { useEffect } from 'react';

/**
 * Anima elementos .reveal al entrar en pantalla.
 * deps: volver a observar cuando cambia el contenido (ej. servicios cargados desde API).
 */
export function useScrollReveal(deps = []) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    const observeNew = () => {
      document.querySelectorAll('.reveal:not(.visible)').forEach((el) => {
        observer.observe(el);
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
          el.classList.add('visible');
          observer.unobserve(el);
        }
      });
    };

    observeNew();
    const t = setTimeout(observeNew, 150);

    return () => {
      clearTimeout(t);
      observer.disconnect();
    };
  }, deps);
}
