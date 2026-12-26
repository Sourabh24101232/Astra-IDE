import { useEffect } from "react"
import { BrowserRouter, Route, Routes } from "react-router-dom"
import { useDispatch } from "react-redux"
import Dashboard from "./pages/Dashboard"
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
      </Routes>
    </BrowserRouter>
  )
}

export default App
