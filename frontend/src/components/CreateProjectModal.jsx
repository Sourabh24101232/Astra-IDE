import { useState } from "react"
import { motion } from "motion/react"
import { X } from "lucide-react"
import { createProject } from "../features/project"
import { createRootFolder } from "../features/file"
import { useDispatch } from "react-redux"
import { addNewProject } from "../redux/projectSlice"

function CreateProjectModal({ onClose }) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()

  const handleCreateProject = async () => {
    if (!name.trim() || loading) return
    setLoading(true)
    const data = await createProject({ name: name.trim(), description })
    if (data) {
      await createRootFolder({ projectId: data._id, projectName: data.name })
      dispatch(addNewProject(data))
      onClose?.()
    }
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/50"
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="relative w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl shadow-black/15 dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-black/60"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-white/[0.08]">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-zinc-950 dark:text-white">
              New project
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Create a project folder and start editing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-white/[0.07] dark:hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <label
              htmlFor="project-name-input"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Project name
            </label>
            <input
              id="project-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. portfolio-site"
              autoFocus
              className="h-10 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-[#0E0E10] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="project-desc-input"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Description <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              id="project-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Short note about what this project does"
              className="w-full resize-none rounded-md border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-950 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-[#0E0E10] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/70 px-5 py-3.5 dark:border-white/[0.08] dark:bg-[#0E0E10]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-zinc-200 bg-white px-4 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/[0.1] dark:bg-transparent dark:text-zinc-300 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !name.trim()}
            onClick={handleCreateProject}
            className="h-9 rounded-md bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {loading ? "Creating..." : "Create project"}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default CreateProjectModal
