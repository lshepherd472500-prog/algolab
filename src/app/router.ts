import { useEffect, useState } from 'react';

export interface Route {
  /** 第一段路径，'' 表示首页 */
  path: string;
  segments: string[];
  query: URLSearchParams;
}

/** 解析 `#/lab/bubble?n=32&f=10` 这类 hash */
export function parseHash(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
  const queryPart = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
  const segments = pathPart.split('/').filter(Boolean);
  return { path: segments[0] ?? '', segments, query: new URLSearchParams(queryPart) };
}

/**
 * 内部导航栈。
 * 浏览器后退在 SPA 里体验很差（用户常在同一个 hash 上跳来跳去），
 * 所以自己维护一份，页面上的「返回」按钮读它。
 */
const stack: string[] = [];

function remember(hash: string): void {
  const normalized = hash || '#/';
  if (stack[stack.length - 1] === normalized) return;
  stack.push(normalized);
  if (stack.length > 30) stack.shift();
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => {
    const initial = window.location.hash || '#/';
    remember(initial);
    return parseHash(initial);
  });

  useEffect(() => {
    const onChange = () => {
      const hash = window.location.hash || '#/';
      remember(hash);
      setRoute(parseHash(hash));
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

export function navigate(to: string): void {
  if (window.location.hash === to) return;
  window.location.hash = to;
}

/**
 * 替换当前地址但不产生历史（用于同步输入参数、分享帧号）。
 * 同时要把导航栈顶一起改掉，否则「返回」会退回到参数不一致的旧地址。
 */
export function replaceRoute(hash: string): void {
  if (window.location.hash === hash) return;
  window.history.replaceState(null, '', hash);
  if (stack.length > 0) stack[stack.length - 1] = hash;
}

/** 回上一页；没有历史就回算法库 */
export function goBack(): void {
  if (stack.length > 1) {
    stack.pop();
    const target = stack[stack.length - 1]!;
    window.location.hash = target;
    return;
  }
  window.location.hash = '#/';
}
