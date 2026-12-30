import { useState } from "react"
import { Pencil, Star, Trash2 } from "lucide-react"
import { deleteProject, toggleStar } from "../features/project"
import { useDispatch } from "react-redux"
import { setDeleteProject, starProject } from "../redux/projectSlice"
import { useNavigate } from "react-router-dom"
import EditProjectModal from "./EditProjectModal"

function ProjectCard({ project }) {
  const [loadingStar, setLoadingStar] = useState(false)
  const [loadingDelete, setLoadingDelete] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleToggleStar = async (e) => {
    e.stopPropagation()
    if (loadingStar) return
    setLoadingStar(true)
    const updated = await toggleStar(project?._id)
    if (updated) {
      dispatch(starProject(project?._id))
    }
    setLoadingStar(false)
  }

  const handleDelete = async () => {
    setLoadingDelete(true)
    const deleted = await deleteProject(project?._id)
    if (deleted) {
      dispatch(setDeleteProject(project?._id))
    }
    setLoadingDelete(false)
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => navigate(`/project/${project?._id}`)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            navigate(`/project/${project?._id}`)
          }
        }}
        className="group relative flex cursor-pointer flex-col rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-white/[0.08] dark:bg-[#111113] dark:hover:border-white/[0.16] dark:hover:bg-[#151518]"
      >
      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate font-display text-[14px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
          {project.name}
        </h3>
        <button
          type="button"
          disabled={loadingStar}
          onClick={handleToggleStar}
          aria-label={project.starred ? "Unstar project" : "Star project"}
          className={`shrink-0 rounded p-1 transition-colors hover:text-amber-500 ${
            project.starred
              ? "text-amber-500 opacity-100"
              : "text-zinc-400 opacity-0 group-hover:opacity-100 dark:text-zinc-500"
          } ${loadingStar ? "cursor-wait opacity-60" : ""}`}
        >
          <Star
            size={14}
            strokeWidth={1.75}
            className={project.starred ? "fill-amber-500 text-amber-500" : ""}
          />
        </button>
      </div>

      <p className="mt-1.5 line-clamp-2 min-h-[2.6em] text-[13px] leading-snug text-zinc-500 dark:text-zinc-400">
        {project.description || "No description"}
      </p>

      <div
        className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-white/[0.06]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-600">
          {project.updatedAt
            ? new Date(project.updatedAt).toLocaleDateString()
            : "Workspace"}
        </span>

        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-white/[0.07] dark:hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loadingDelete}
              onClick={handleDelete}
              className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              title="Rename / edit project"
              aria-label="Edit project"
              onClick={() => setEditOpen(true)}
              className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
            >
              <Pencil size={13} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              title="Delete project"
              aria-label="Delete project"
              onClick={() => setConfirmDelete(true)}
              className="rounded p-1 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-500 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            >
              <Trash2 size={13} strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>
      </div>

      {editOpen && (
        <EditProjectModal
          project={project}
          onClose={() => setEditOpen(false)}
        />
      )}
    </>
  )
}

export default ProjectCard
