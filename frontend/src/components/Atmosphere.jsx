const STARS = Array.from({ length: 35 }, (_, i) => ({
  id: i,
  variant: i % 5,
  top: `${(i * 37) % 95}%`,
  left: `${(i * 61) % 98}%`,
  delay: `${(i % 7) * 0.4}s`,
}));

const Atmosphere = () => {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="moon" />
      <div className="star-field">
        {STARS.map((star) => (
          <span
            className={`star star-${star.variant}`}
            key={star.id}
            style={{
              top: star.top,
              left: star.left,
              animationDelay: star.delay,
            }}
          />
        ))}
      </div>
      <div className="shooting-star shooting-one" />
      <div className="shooting-star shooting-two" />
      <div className="glow-orb" />
    </div>
  );
};

export default Atmosphere;
