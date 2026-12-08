import { Provider } from 'react-redux';
import { store } from '../../store';
import ThemeProvider from './ThemeProvider';
import I18nProvider from './I18nProvider';
import SocketProvider from './SocketProvider';

export default function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <I18nProvider>
          <SocketProvider>{children}</SocketProvider>
        </I18nProvider>
      </ThemeProvider>
    </Provider>
  );
}
