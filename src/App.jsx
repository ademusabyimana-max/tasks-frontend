import { useAuth } from './AuthContext'
import { request, createTask, register } from './client'

import {
  Routes,
  Route,
  Navigate,
  useParams,
  Link,
  useSearchParams,
  useNavigate,
} from 'react-router-dom'

import { useEffect, useState, useRef } from 'react'
import Layout from './Layout'
import './App.css'

function TasksList() {
  const [searchParams, setSearchParams] = useSearchParams()

  const requestedPage = Number(searchParams.get('page') || '1')
  const page =
    Number.isInteger(requestedPage) && requestedPage >= 1
      ? requestedPage
      : 1

  const refresh = searchParams.get('refresh')

  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [pages, setPages] = useState(1)

  useEffect(() => {
    async function loadTasks() {
      setLoading(true)
      setError('')

      try {
        const data = await request(
          '/tasks?page=' + page + '&per_page=10'
        )

        setTasks(data.items)
        setPages(data.pages)
      } catch (error) {
        console.error('Tasks API error:', error)
        setError(error.message || 'Unable to load tasks.')
      } finally {
        setLoading(false)
      }
    }

    loadTasks()
  }, [page, refresh])

  async function handleDelete(taskId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmed) {
      return
    }

    setDeleteError('')

    try {
      await request('/tasks/' + taskId, {
        method: 'DELETE',
      })

      // Keep the current page and trigger a fresh fetch.
      setSearchParams((previousParams) => {
        const nextParams = new URLSearchParams(previousParams)
        nextParams.set('refresh', String(Date.now()))
        return nextParams
      })
    } catch (error) {
      console.error('Delete failed:', error)

      if (error.status === 403) {
        setDeleteError("You're not allowed to delete this task.")
      } else if (error.status === 404) {
        setDeleteError(
          'This task could not be found. It may have already been deleted.'
        )
      } else {
        setDeleteError(error.message || 'Unable to delete task.')
      }
    }
  }

  return (
    <div className="app-shell">
      <h2>My Tasks</h2>

      {loading && <p>Loading tasks...</p>}

      {error && <p>Error: {error}</p>}

      {deleteError && <p>Error: {deleteError}</p>}

      {!loading && !error && tasks.length === 0 && (
        <p>No tasks found.</p>
      )}

      {!loading && !error && tasks.length > 0 && (
        <div>
          {tasks.map((task) => (
            <div key={task.id}>
              <h3>
                <Link to={`/tasks/${task.id}`}>
                  {task.title}
                </Link>
              </h3>

              <p>{task.description}</p>

              <p>
                Status: {task.done ? 'Completed' : 'Not completed'}
              </p>

              <p>Due date: {task.due_date || 'No due date'}</p>

              <button
                type="button"
                onClick={() => handleDelete(task.id)}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && (
        <div>
          <button
            onClick={() => setSearchParams({ page: String(page - 1) })}
            disabled={page === 1}
          >
            Previous
          </button>

          <span> Page {page} of {pages} </span>

          <button
            onClick={() => setSearchParams({ page: String(page + 1) })}
            disabled={page === pages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

function TaskDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    async function loadTask() {
      setLoading(true)
      setError('')
      setNotFound(false)

      try {
        const data = await request(`/tasks/${id}`)
        setTask(data)
      } catch (error) {
        if (error.status === 404) {
          setNotFound(true)
        } else {
          setError(error.message || 'Unable to load task.')
        }
      } finally {
        setLoading(false)
      }
    }

    loadTask()
  }, [id])

  async function handleDeleteClick() {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmed) {
      return
    }

    setDeleteError('')

    try {
      await request(`/tasks/${id}`, {
        method: 'DELETE',
      })

      navigate('/tasks')
    } catch (error) {
      console.error('Delete failed:', error)

      if (error.status === 403) {
        setDeleteError("You're not allowed to delete this task.")
      } else if (error.status === 404) {
        setDeleteError(
          'This task could not be found. It may have already been deleted.'
        )
      } else {
        setDeleteError(error.message || 'Unable to delete task.')
      }
    }
  }

  return (
    <div className="app-shell">
      <h2>Task Details</h2>

      {loading && <p>Loading task...</p>}

      {notFound && <p>Task not found.</p>}

      {error && <p>Error: {error}</p>}

      {deleteError && <p>Error: {deleteError}</p>}

      {!loading && !notFound && !error && task && (
        <div>
          <h3>{task.title}</h3>
          <p>{task.description || 'No description'}</p>
          <p>Status: {task.done ? 'Completed' : 'Not completed'}</p>
          <p>Due date: {task.due_date || 'No due date'}</p>

          <button
            type="button"
            onClick={() => navigate(`/tasks/${id}/edit`)}
          >
            Edit task
          </button>

          <button type="button" onClick={handleDeleteClick}>
            Delete task
          </button>
        </div>
      )}
    </div>
  )
}

function TaskForm({ initialValues, onSubmitTask }) {
  const [title, setTitle] = useState(initialValues.title || '')
  const [description, setDescription] = useState(
    initialValues.description || ''
  )
  const [dueDate, setDueDate] = useState(
    initialValues.due_date || ''
  )

  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionLock = useRef(false)

  async function handleSubmit(event) {
    event.preventDefault()

    if (submissionLock.current) return

    setError('')

    if (!title.trim()) {
      setError('Title is required.')
      return
    }

    submissionLock.current = true

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      done: false,
      due_date: dueDate || null,
    }

    setIsSubmitting(true)

    try {
      await onSubmitTask(taskData)
    } catch (error) {
      console.error('Task submission error:', error)
      setError(error.message || 'Unable to save task.')
    } finally {
      submissionLock.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label>Title *</label>
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
      </div>

      <div>
        <label>Description</label>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div>
        <label>Due Date</label>
        <input
          type="date"
          value={dueDate || ''}
          onChange={(event) => setDueDate(event.target.value)}
        />
      </div>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save Task'}
      </button>
    </form>
  )
}

function CreateTask() {
  const navigate = useNavigate()

  async function handleCreateTask(taskData) {
    const createdTask = await createTask(taskData)

    if (createdTask?.id) {
      navigate(`/tasks/${createdTask.id}`)
    } else {
      throw new Error(
        'Task was created, but the server did not return its ID.'
      )
    }
  }

  return (
    <div className="app-shell">
      <h2>Create Task</h2>

      <TaskForm
        initialValues={{
          title: '',
          description: '',
          due_date: null,
        }}
        onSubmitTask={handleCreateTask}
      />
    </div>
  )
}

function EditTask() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    async function loadTask() {
      setLoading(true)
      setError('')
      setNotFound(false)

      try {
        const data = await request(`/tasks/${id}`)
        setTask(data)
      } catch (error) {
        if (error.status === 404) {
          setNotFound(true)
        } else {
          setError(error.message || 'Unable to load task.')
        }
      } finally {
        setLoading(false)
      }
    }

    loadTask()
  }, [id])

  async function handleUpdateTask(taskData) {
    await request(`/tasks/${id}`, {
      method: 'PATCH',
      body: taskData,
    })

    navigate(`/tasks/${id}`)
  }

  return (
    <div className="app-shell">
      <h2>Edit Task</h2>

      {loading && <p>Loading task...</p>}

      {notFound && <p>Task not found.</p>}

      {error && <p>Error: {error}</p>}

      {!loading && !notFound && !error && task && (
        <TaskForm
          initialValues={task}
          onSubmitTask={handleUpdateTask}
        />
      )}
    </div>
  )
}

function Profile() {
  return (
    <div className="app-shell">
      <h2>Profile</h2>
    </div>
  )
}

function NotFound() {
  return (
    <div className="app-shell">
      <h2>Page not found</h2>
    </div>
  )
}

function Login() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(username, password)
      window.location.href = '/tasks'
    } catch (error) {
      setError(error.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app-shell">
      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <div>
          <label>Username</label>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </div>

        <div>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && <p>Error: {error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Log In'}
        </button>
      </form>
    </div>
  )
}


function Register() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [apiError, setApiError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()

    setIsSubmitting(true)
    setApiError(null)

    try {
      await register(username, password)
      navigate('/login')
    } catch (error) {
      setApiError(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="app-shell">
      <h2>Register</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="register-username">Username</label>
          <input
            id="register-username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {apiError && (
          <p role="alert">{apiError.message}</p>
        )}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Registering...' : 'Create Account'}
        </button>
      </form>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/tasks" replace />} />
        <Route path="tasks" element={<TasksList />} />
        <Route path="tasks/new" element={<CreateTask />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="tasks/:id/edit" element={<EditTask />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
