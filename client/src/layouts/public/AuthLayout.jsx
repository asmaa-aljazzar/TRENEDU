import { Outlet } from 'react-router-dom'
import { Brand } from '../../components/shared/ui'
import './AuthLayout.css'

export function AuthLayout() {
  return <div className="auth-layout">
    <a className="button skip-content" href="#auth-content">Skip to account form</a>
    <aside className="auth-layout__visual">
      <div className="auth-layout__brand"><Brand /></div>
      <img className="auth-layout__image" src="/auth/filmmaker.jpg" alt="" fetchPriority="high" />
      <div className="auth-layout__message">
        <p>Make something<br />worth watching.</p>
        <span>A creative studio for learning by doing.</span>
      </div>
    </aside>
    <main className="auth-layout__content" id="auth-content" tabIndex={-1}>
      <Outlet />
    </main>
  </div>
}
