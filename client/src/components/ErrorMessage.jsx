import { AlertCircle } from 'lucide-react';
import { forwardRef } from 'react';

const ErrorMessage = forwardRef(function ErrorMessage(
  { id, message, variant = 'inline' },
  ref
) {
  if (!message) {
    return null;
  }

  const className = variant === 'banner' ? 'error-banner' : 'error-text';
  return (
    <p ref={ref} id={id} className={className} role="alert" tabIndex={variant === 'banner' ? -1 : undefined}>
      <AlertCircle size={16} aria-hidden="true" className="error-icon" />
      <span>{message}</span>
    </p>
  );
});

export default ErrorMessage;
