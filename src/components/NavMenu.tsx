import { useEffect, useRef, useState } from 'react';

export interface NavItem {
  href: string;
  label: string;
}

export interface NavMenuProps {
  label: string;
  items: NavItem[];
  /** 当前路由，用于高亮当前项 */
  active?: string;
}

/** 右上角的二级菜单：收起时只占一个按钮，展开后是内容清单 */
export function NavMenu({ label, items, active }: NavMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="navmenu" ref={ref}>
      <button
        type="button"
        className={`navmenu-btn${open ? ' open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <span className="caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="navmenu-panel" role="menu">
          {items.map((item) => (
            <a
              key={item.href}
              role="menuitem"
              href={item.href}
              className={item.href === active ? 'active' : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
