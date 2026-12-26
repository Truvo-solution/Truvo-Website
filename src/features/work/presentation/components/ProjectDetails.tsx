import Image from 'next/image';
import type { PublicProject } from '@/features/work/domain/project';

export function ProjectDetails({ project }: { project: PublicProject }) {
  return (
    <main id="main" className="section-pad container section-dark project-details">
      <a href="/">Back to website</a>
      <p className="eyebrow">{project.category}</p>
      <h1>{project.title}</h1>
      <p>{project.description}</p>
      {project.websiteUrl && (
        <a href={project.websiteUrl} target="_blank" rel="noopener noreferrer">
          Visit website (opens in a new tab)
        </a>
      )}
      {project.images.map((image, index) => (
        <figure key={image.url + index}>
          <Image
            src={image.url}
            alt={image.alt}
            width={1440}
            height={960}
            referrerPolicy="no-referrer"
            unoptimized
            sizes="(max-width: 800px) 90vw, 1000px"
            style={{ width: '100%', height: 'auto' }}
          />
        </figure>
      ))}
      <a href="/#contact">Discuss a project</a>
    </main>
  );
}
