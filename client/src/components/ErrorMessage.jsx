export default function ErrorMessage({ message, variant = 'inline' }) {
  if (!message) {
    return null;
  }

  const className = variant === 'banner' ? 'error-banner' : 'error-text';
  return (
    <p className={className} role="alert">
      {message}
    </p>
  );
}
