import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { motion } from "motion/react"
import { X } from "lucide-react"
import { useDispatch } from "react-redux"
import { updateProject } from "../features/project"
import { updateProjectInStore } from "../redux/projectSlice"

function EditProjectModal({ project, onClose }) {
  const [name, setName] = useState(project?.name || "")
  const [description, setDescription] = useState(project?.description || "")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const dispatch = useDispatch()

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const handleSave = async (e) => {
    e?.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || loading) return
    setError("")
    setLoading(true)

    const updated = await updateProject(project._id, {
      name: trimmedName,
      description: description.trim(),
    })

    setLoading(false)
    if (!updated) {
      setError("Could not update project. Please try again.")
      return
    }

    dispatch(updateProjectInStore(updated))
    onClose?.()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <motion.div
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/50"
      />

      <motion.form
        onSubmit={handleSave}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="relative w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl shadow-black/15 dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-black/60"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-white/[0.08]">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-zinc-950 dark:text-white">
              Edit project
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Update the project name or description.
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
          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-project-name"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Project name
            </label>
            <input
              id="edit-project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. portfolio-site"
              autoFocus
              className="h-10 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-[#0E0E10] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="edit-project-desc"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Description{" "}
              <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <textarea
              id="edit-project-desc"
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
            type="submit"
            disabled={loading || !name.trim()}
            className="h-9 rounded-md bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {loading ? "Saving..." : "Save changes"}
          </button>
        </div>
      </motion.form>
    </div>,
    document.body
  )
}

export default EditProjectModal
