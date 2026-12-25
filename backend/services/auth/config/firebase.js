import fs from "fs"
import { cert, getApps, initializeApp } from "firebase-admin/app"

const serviceAccountUrl = new URL("../serviceAccountKey.json", import.meta.url)

let app = null

if (getApps().length > 0) {
  app = getApps()[0]
} else if (fs.existsSync(serviceAccountUrl)) {
  const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountUrl, "utf8"))
  app = initializeApp({
    credential: cert(serviceAccount),
  })
} else {
  console.warn("firebase: missing backend/services/auth/serviceAccountKey.json — Google/GitHub login disabled until added")
}

export { app }
