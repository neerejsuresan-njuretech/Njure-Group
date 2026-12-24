import {renderToString} from 'react-dom/server';
import {StaticRouter} from 'react-router-dom';
import App from './App.tsx';

/** Used by the build only: the finished HTML of one page. */
export function render(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );
}
