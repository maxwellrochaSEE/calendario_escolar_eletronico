import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';

const SHAPE_IDS = ['shape-1', 'shape-2', 'shape-3', 'shape-4'];

/** Tempo mínimo de exibição da splash — App.tsx usa o mesmo valor para só liberar a
 * tela seguinte quando a barra de progresso abaixo terminar de encher. Duração intencional
 * (6,5s); a splash local (loading.html) que abre instantaneamente ao lançar o app é só para
 * cobrir o tempo do servidor Node subir — ela não deve, e não precisa, adiantar ou encurtar
 * esta aqui, que é a splash "de verdade" e mantém sua duração planejada independentemente. */
export const SPLASH_MIN_DURATION_MS = 6500;

export default function SplashScreen() {
  const shapesRef = useRef<(HTMLDivElement | null)[]>([]);
  const iconBoxRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const shapes = shapesRef.current;

      const tl = gsap.timeline({ defaults: { ease: 'back.out(1.7)' } });
      tl.fromTo(
        shapes,
        { scale: 0, opacity: 0, rotation: -90 },
        { scale: 1, opacity: 1, rotation: 0, duration: 0.6, stagger: 0.08 },
      )
        .fromTo(titleRef.current, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, '-=0.3')
        .fromTo(subtitleRef.current, { opacity: 0 }, { opacity: 1, duration: 0.4 }, '-=0.2')
        .add(() => {
          gsap.to(shapes, {
            rotation: '+=360',
            duration: 8,
            repeat: -1,
            ease: 'none',
            stagger: { each: 0.5, repeat: -1 },
          });
          gsap.to(iconBoxRef.current, {
            scale: 1.03,
            duration: 2,
            yoyo: true,
            repeat: -1,
            ease: 'sine.inOut',
          });
        });

      // Barra de progresso: enche do 0 ao 100% ao longo de toda a duração mínima da
      // splash, independente da timeline de entrada/loop acima.
      gsap.fromTo(
        progressRef.current,
        { width: '0%' },
        { width: '100%', duration: SPLASH_MIN_DURATION_MS / 1000, ease: 'linear' },
      );
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="splash-screen">
      <div className="splash-container">
        <div className="icon-box" ref={iconBoxRef}>
          {SHAPE_IDS.map((id, i) => (
            <div
              key={id}
              className={`shape ${id}`}
              ref={(el) => {
                shapesRef.current[i] = el;
              }}
            />
          ))}
        </div>
        <div className="title-container">
          <h1 className="app-title" ref={titleRef}>
            Calendário <span>Escolar</span>
          </h1>
          <p className="subtitle" ref={subtitleRef}>
            Conforme Resoluções SEE-MG
          </p>
          <p className="splash-version">Versão {__APP_VERSION__}</p>
        </div>
        <div className="splash-progress-track">
          <div className="splash-progress-fill" ref={progressRef} />
        </div>
      </div>
    </div>
  );
}
