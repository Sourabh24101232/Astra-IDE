import { useEffect } from "react"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import { useDispatch } from "react-redux"
import Dashboard from "./pages/Dashboard"
import ProjectPage from "./pages/ProjectPage"
import Plan from "./pages/Plan"
import { me } from "./features/me"
import { setUserData } from "./redux/userSlice"

function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    let cancelled = false
    const fetchCurrentUser = async () => {
      const data = await me()
      if (!cancelled) {
        dispatch(setUserData(data))
      }
    }
    fetchCurrentUser()
    return () => {
      cancelled = true
    }
  }, [dispatch])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/project/:id" element={<ProjectPage />} />
        <Route path="/plan" element={<Plan />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
