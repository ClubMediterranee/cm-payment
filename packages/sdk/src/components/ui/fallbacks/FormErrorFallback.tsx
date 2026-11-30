import type { FallbackProps } from 'react-error-boundary';

import { useCapsConfigContext } from '../../../hooks/utils/useCapsConfigContext';
import { getErrorMessage } from '../../../utils/apiError';

export const FormErrorFallback = ({ error }: FallbackProps) => {
  const { content } = useCapsConfigContext();
  console.error(error);
  return (
    <div className="p-40 text-center">
      <h2 className="text-b2 font-semibold text-red mb-16">{content.errors.title}</h2>
      <p className="text-b4 text-darkGrey">{getErrorMessage(content, error)}</p>
    </div>
  );
};
