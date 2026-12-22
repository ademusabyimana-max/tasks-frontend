import { useState } from 'react'
import './App.css'

function App() {
  const [tasks, setTasks] = useState([])
  const [newTask, setNewTask] = useState('')

  function addTask() {
    if (newTask.trim() === '') return

    const task = {
      id: Date.now(),
      title: newTask,
      done: false
    }

    setTasks([...tasks, task])
    setNewTask('')
  }

  return (
    <div className="app">
      <h1>Simple Task Manager</h1>
      <p>Keep track of your everyday responsibilities.</p>

      <div className="task-form">
        <input
          type="text"
          placeholder="Enter a new task..."
          value={newTask}
          onChange={(event) => setNewTask(event.target.value)}
        />

        <button onClick={addTask}>Add Task</button>
      </div>

      <h2>My Tasks</h2>

      {tasks.length === 0 ? (
        <p>No tasks yet. Add your first task!</p>
      ) : (
        <ul>
          {tasks.map((task) => (
            <li key={task.id}>{task.title}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default App
