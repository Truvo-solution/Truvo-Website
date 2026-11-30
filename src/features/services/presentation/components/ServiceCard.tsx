import { serviceIcons } from '@/features/services/presentation/icons';
import { ArrowUpRight } from 'lucide-react';
import type { Service } from '@/features/services/domain/services';
import { TiltSurface } from '@/shared/ui/TiltSurface';

type ServiceCardProps = { service: Service };

export function ServiceCard({ service }: ServiceCardProps) {
  const Icon = serviceIcons[service.number];
  return (
    <TiltSurface className="service-card-tilt" maxTilt={5.5}>
      <article className="service-card">
        <div className="service-card__top">
          <span className="service-card__number">{service.number}</span>
          <span className="service-card__icon">
            <Icon size={22} strokeWidth={1.7} />
          </span>
        </div>
        <h3>{service.title}</h3>
        <p className="service-card__lead">{service.description}</p>
        <p className="service-card__detail">{service.detail}</p>
        <div className="service-card__bottom">
          <div className="tag-list">
            {service.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <a className="icon-link" href="#contact" aria-label={`Enquire about ${service.title}`}>
            <ArrowUpRight size={19} />
          </a>
        </div>
      </article>
    </TiltSurface>
  );
}
