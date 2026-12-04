import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { clearResourceCache, useResource } from '../lib/useResource';
import { navFor, prefetch, titleFor } from '../routes';
import { Icon } from './Icon';
import { Brand, PageSpinner } from './ui';

const roleLabel = { admin: 'Administrador', operador: 'Operador', cliente: 'Cliente' } as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

/** Estrutura das telas internas: menu lateral, barra no celular e conteúdo. */
export function AppShell() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const isAdmin = profile?.role === 'admin';

  const { data: pending } = useResource(
    () => (isAdmin ? api.pendingCount() : Promise.resolve({ count: 0 })),
    [isAdmin, location.pathname],
    isAdmin ? 'pendingCount' : undefined,
  );

  // A cada troca de tela: fecha o menu, volta ao topo, atualiza o título da
  // aba e leva o foco ao conteúdo (leitores de tela anunciam a nova página).
  useEffect(() => {
    setMenuOpen(false);
    document.title = `${titleFor(location.pathname)} · Dyno Flow`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  // Menu do celular: foco entra no menu ao abrir e volta ao botão ao fechar.
  const menuButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (menuOpen) {
      wasOpen.current = true;
      document.querySelector<HTMLElement>('#menu-lateral .nav__link')?.focus();
      const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
    if (wasOpen.current && document.activeElement === document.body) {
      menuButton.current?.focus();
    }
    wasOpen.current = false;
  }, [menuOpen]);

  async function logout() {
    await signOut();
    clearResourceCache();
    navigate('/login', { replace: true });
  }

  if (!profile) return null;
  const groups = navFor(profile.role);

  return (
    <div className="shell" data-menu={menuOpen ? 'open' : 'closed'}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>

      <header className="topbar">
        <button
          ref={menuButton}
          type="button"
          className="btn btn--ghost btn--icon"
          aria-label="Abrir menu"
          aria-expanded={menuOpen}
          aria-controls="menu-lateral"
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" />
        </button>
        <Brand />
      </header>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}

      <aside className="sidebar" id="menu-lateral" aria-label="Menu principal">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <NavLink to="/" className="sidebar__brand" aria-label="Dyno Flow, início">
            <Brand />
          </NavLink>
          {menuOpen && (
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              aria-label="Fechar menu"
              onClick={() => setMenuOpen(false)}
            >
              <Icon name="close" />
            </button>
          )}
        </div>

        <nav className="nav" aria-label="Seções">
          {groups.map((group) => (
            <div className="nav__group" key={group.heading}>
              <p className="nav__heading">{group.heading}</p>
              {group.items.map((item) => {
                const count = item.badge === 'pending' ? pending?.count ?? 0 : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className="nav__link"
                    onMouseEnter={() => prefetch(item.page)}
                    onFocus={() => prefetch(item.page)}
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    {count > 0 && (
                      <span className="nav__count" aria-label={`${count} pendentes`}>
                        {count}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar__user">
          <span className="avatar" aria-hidden="true">
            {initials(profile.displayName)}
          </span>
          <div className="sidebar__user-text">
            <p className="sidebar__user-name">{profile.displayName}</p>
            <p className="sidebar__user-role">{profile.role ? roleLabel[profile.role] : ''}</p>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Sair da conta"
            title="Sair"
            onClick={() => void logout()}
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main id="conteudo" className="main" ref={mainRef} tabIndex={-1}>
        <Suspense fallback={<PageSpinner />}>
          <div key={location.pathname}>
            <Outlet />
          </div>
        </Suspense>
      </main>
    </div>
  );
}
