import { createRoot } from "react-dom/client"
import { Provider } from "react-redux"
import { MotionConfig } from "motion/react"
import "./index.css"
import App from "./App.jsx"
import { store } from "./redux/store.js"

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </Provider>
)
