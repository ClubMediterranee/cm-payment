import './App.css';

import { CapsApiError } from '@clubmed/caps';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';

import { RootProviders } from './providers/RootProvider';
import { Router } from './Router';

const AppErrorFallback = ({ error }: FallbackProps) => (
  <h1>{(error instanceof CapsApiError && error.userMessage) || 'Something went wrong'}</h1>
);

function App() {
  return (
    <ErrorBoundary FallbackComponent={AppErrorFallback}>
      <RootProviders>
        <Router />
      </RootProviders>
    </ErrorBoundary>
  );
}

export default App;
