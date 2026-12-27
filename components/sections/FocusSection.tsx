interface FocusSectionProps {
  eyebrow: string;
  heading: string;
  intro: string;
  points: { title: string; description: string }[];
}

export default function FocusSection({ eyebrow, heading, intro, points }: FocusSectionProps) {
  return (
    <section id="focus" className="w-full py-16 sm:py-24 bg-softpink/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-eyebrow text-bordeaux/90 mb-2 inline-block">
            {eyebrow}
          </span>
          <h2 className="text-[28px] sm:text-[36px] md:text-[48px] font-extrabold tracking-tightest text-bordeaux leading-tight">
            {heading}
          </h2>
          <p className="text-muted text-sm sm:text-base mt-3 leading-relaxed">{intro}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {points.map((point) => (
            <div key={point.title} className="bg-white p-5 sm:p-7 rounded-card-lg border border-cotton shadow-sm">
              <h3 className="text-lg font-extrabold text-bordeaux mb-2 leading-snug">{point.title}</h3>
              <p className="text-muted text-sm sm:text-base leading-relaxed">{point.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
