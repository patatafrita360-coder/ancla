import { Anchor, BarChart3, Compass, Settings2, Timer } from 'lucide-react';
import type { AppTab } from '../types/ancla';

interface NavigationProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
  focusActive: boolean;
}

const ITEMS: { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: 'hoy', label: 'Hoy', icon: Compass },
  { id: 'enfoque', label: 'Enfoque', icon: Timer },
  { id: 'progreso', label: 'Progreso', icon: BarChart3 },
  { id: 'configurar', label: 'Configurar', icon: Settings2 },
];

export function Navigation({ activeTab, onSelect, focusActive }: NavigationProps) {
  return (
    <>
      <aside className="sidebar-nav" aria-label="Navegación principal">
        <div className="brand-row">
          <div className="brand-logo">
            <Anchor size={18} />
          </div>
          <div>
            <div className="brand-name">Ancla</div>
            <div className="brand-tag">Recupera tu atención</div>
          </div>
        </div>

        <nav className="sidebar-links">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => onSelect(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'enfoque' && focusActive && (
                  <span className="pill pill-teal" style={{ marginLeft: 'auto', padding: '2px 7px' }}>
                    Activo
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <nav className="bottom-nav" aria-label="Navegación móvil">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
