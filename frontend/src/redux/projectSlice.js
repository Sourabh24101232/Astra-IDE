import { createSlice } from "@reduxjs/toolkit"

const projectSlice = createSlice({
  name: "project",
  initialState: {
    projects: [],
    currentProject: null,
  },
  reducers: {
    setProjects: (state, action) => {
      state.projects = action.payload
    },
    setCurrentProject: (state, action) => {
      state.currentProject = action.payload
    },
    addNewProject: (state, action) => {
      state.projects.unshift(action.payload)
    },
    starProject: (state, action) => {
      const project = state.projects.find((p) => p._id === action.payload)
      if (project) {
        project.starred = !project.starred
      }
    },
    updateProjectInStore: (state, action) => {
      const updated = action.payload
      if (!updated?._id) return
      const idx = state.projects.findIndex((p) => p._id === updated._id)
      if (idx !== -1) {
        state.projects[idx] = { ...state.projects[idx], ...updated }
      }
      if (state.currentProject?._id === updated._id) {
        state.currentProject = { ...state.currentProject, ...updated }
      }
    },
    setDeleteProject: (state, action) => {
      state.projects = state.projects.filter((p) => p._id !== action.payload)
    },
  },
})

export const {
  setProjects,
  addNewProject,
  starProject,
  updateProjectInStore,
  setDeleteProject,
  setCurrentProject,
} = projectSlice.actions
export default projectSlice.reducer
