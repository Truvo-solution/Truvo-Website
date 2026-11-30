type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
  align?: 'left' | 'center';
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
  align = 'left',
}: SectionHeadingProps) {
  return (
    <div
      className={`section-heading ${light ? 'section-heading--light' : ''} section-heading--${align}`}
    >
      <p className="eyebrow">
        <span className="eyebrow__mark" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2>{title}</h2>
      {description && <p className="section-heading__description">{description}</p>}
    </div>
  );
}
