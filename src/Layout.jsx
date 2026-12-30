import { Outlet, Navigate, NavLink } from 'react-router-dom'
import { useAuth } from './AuthContext'

function Layout() {
  const { checking, currentUser } = useAuth()

  // 1. Wait while checking the saved token
  if (checking) {
    return <p>Checking session...</p>
  }

  // 2. Redirect if nobody is logged in
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  // 3. Show the protected layout
  return (
    <div>
      <header>
        <h1>Simple Task Manager</h1>
        <nav>
          <NavLink to="/tasks">My Tasks</NavLink>
          {' | '}
          <NavLink to="/tasks/new">Create Task</NavLink>
          {' | '}
          <NavLink to="/profile">Profile</NavLink>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
