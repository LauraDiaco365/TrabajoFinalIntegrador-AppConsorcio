function ModuleCard({
  variant,
  symbol,
  title,
  description,
  onClick,
}) {
  return (
    <button
      className={`${variant}-module-card`}
      type="button"
      onClick={onClick}
    >
      <span className={`${variant}-module-icon`} aria-hidden="true">
        {symbol}
      </span>

      <span className={`${variant}-module-text`}>
        <strong>{title}</strong>
        <span>{description}</span>
      </span>

      <span className={`${variant}-module-arrow`} aria-hidden="true">
        →
      </span>
    </button>
  )
}

export default ModuleCard
