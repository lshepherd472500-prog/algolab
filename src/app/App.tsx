import { useRoute } from './router';
import { Compare } from '../pages/Compare';
import { Detail } from '../pages/Detail';
import { Docs } from '../pages/Docs';
import { Lab } from '../pages/Lab';
import { Library } from '../pages/Library';

export function App() {
  const route = useRoute();

  if (route.path === 'lab') {
    return <Lab algoId={route.segments[1] ?? 'bubble'} query={route.query} />;
  }

  if (route.path === 'a') {
    return <Detail algoId={route.segments[1] ?? 'bubble'} />;
  }

  if (route.path === 'compare') {
    return <Compare />;
  }

  if (route.path === 'ref') {
    const kind = route.segments[1];
    // 老链接 #/ref/method 兼容到指南页，避免历史分享失效
    if (kind === 'glossary') return <Docs kind="glossary" />;
    if (kind === 'guide' || kind === 'method') return <Docs kind="guide" />;
    return <Docs kind="complexity" />;
  }

  return <Library />;
}
