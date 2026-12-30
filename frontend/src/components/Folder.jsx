import { useState } from "react"
import { createPortal } from "react-dom"
import { motion } from "motion/react"
import {
  ChevronRight,
  FilePlus2,
  FolderClosed,
  FolderOpen,
  FolderPlus,
  Pencil,
  Trash,
} from "lucide-react"
import { getFileIcon, getFolderColor } from "../utils/customizeIcon"
import {
  createFile,
  createFolder,
  deleteFile,
  updateFile,
} from "../features/file"

function Folder({ projectId, tree, reloadTree, node, openFile }) {
  const [folderName, setFolderName] = useState("")
  const [fileName, setFileName] = useState("")
  const [open, setOpen] = useState(false)
  const folderColor = getFolderColor(node?.name)
  const [creatingFolderIn, setCreatingFolderIn] = useState(null)
  const [creatingFileIn, setCreatingFileIn] = useState(null)
  const [menu, setMenu] = useState(null)
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState("")

  const handleCreateFolder = async () => {
    const trimmed = folderName.trim()
    if (!trimmed) return
    await createFolder({ projectId, name: trimmed, parentId: node?._id })
    await reloadTree()
  }

  const handleCreateFile = async () => {
    const trimmed = fileName.trim()
    if (!trimmed) return
    const lang = trimmed.includes(".") ? trimmed.split(".").pop() : "plaintext"
    await createFile({
      projectId,
      name: trimmed,
      parentId: node?._id,
      language: lang,
    })
    await reloadTree()
  }

  const handleDeleteFile = async () => {
    await deleteFile(node?._id)
    await reloadTree()
  }

  const handleRenameFile = async () => {
    const trimmed = renameValue.trim()
    if (!trimmed) return
    await updateFile({ name: trimmed, id: node?._id, content: node?.content })
    await reloadTree()
  }

  const handleNewFolder = (folder) => {
    setCreatingFolderIn(folder._id)
    setCreatingFileIn(null)
  }

  const handleNewFile = (folder) => {
    setCreatingFileIn(folder._id)
    setCreatingFolderIn(null)
  }

  if (node.type === "file") {
    const { icon: Icon, color } = getFileIcon(node.name)

    return (
      <div className="relative">
        <motion.div
          whileHover={{ x: 2 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="group flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-zinc-200/60 dark:hover:bg-white/[0.05]"
          onClick={() => openFile(node)}
          onContextMenu={(e) => {
            e.preventDefault()
            setMenu({ x: e.clientX, y: e.clientY })
          }}
        >
          <div className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5">
            <Icon size={13} className={color} />
            <span className="truncate text-[13px] text-zinc-700 transition-colors group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-white">
              {node?.name}
            </span>
          </div>
        </motion.div>

        {menu &&
          createPortal(
            <>
              <motion.div
                className="fixed inset-0 z-40"
                onClick={() => setMenu(null)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.14, ease: "easeOut" }}
                className="fixed z-50 w-52 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg shadow-black/10 dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-black/50"
                style={{ left: menu.x, top: menu.y }}
              >
                <button
                  type="button"
                  className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  onClick={() => {
                    setMenu(null)
                    setRenameValue(node?.name || "")
                    setRenaming(true)
                  }}
                >
                  <Pencil size={13} />
                  Rename
                </button>
                <button
                  type="button"
                  className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  onClick={() => {
                    handleDeleteFile()
                    setMenu(null)
                  }}
                >
                  <Trash size={13} />
                  Delete
                </button>
              </motion.div>
            </>,
            document.body
          )}

        {renaming && (
          <div className="py-1 pl-1">
            <motion.input
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              autoFocus
              value={renameValue}
              placeholder={node?.name}
              className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[13px] text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleRenameFile()
                  setRenameValue("")
                  setRenaming(false)
                }
                if (e.key === "Escape") {
                  setRenameValue("")
                  setRenaming(false)
                }
              }}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative">
      <motion.div
        whileHover={{ x: 2 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className="group flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-zinc-200/60 dark:hover:bg-white/[0.05]"
        onContextMenu={(e) => {
          e.preventDefault()
          setMenu({ x: e.clientX, y: e.clientY })
        }}
      >
        <div
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5"
          onClick={() => setOpen(!open)}
        >
          <motion.div
            animate={{ rotate: open ? 90 : 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="shrink-0"
          >
            <ChevronRight size={14} className="text-zinc-500" />
          </motion.div>

          {open ? (
            <FolderOpen size={16} className={`shrink-0 ${folderColor}`} />
          ) : (
            <FolderClosed size={16} className={`shrink-0 ${folderColor}`} />
          )}

          <span className="truncate text-[13px] text-zinc-700 transition-colors group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-white">
            {node?.name}
          </span>
        </div>

        <div className="hidden items-center gap-0.5 group-hover:flex">
          <button
            type="button"
            title="New file"
            aria-label="New file"
            className="group/tip relative rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={(e) => {
              e.stopPropagation()
              handleNewFile(node)
              setOpen(true)
            }}
          >
            <FilePlus2 size={13} strokeWidth={1.75} />
            <span className="pointer-events-none absolute top-full right-0 z-50 mt-1.5 hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-zinc-700 shadow-md group-hover/tip:block dark:border-white/[0.1] dark:bg-[#18181B] dark:text-zinc-200">
              New file
            </span>
          </button>

          <button
            type="button"
            title="New folder"
            aria-label="New folder"
            className="group/tip relative rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={(e) => {
              e.stopPropagation()
              handleNewFolder(node)
              setOpen(true)
            }}
          >
            <FolderPlus size={13} strokeWidth={1.75} />
            <span className="pointer-events-none absolute top-full right-0 z-50 mt-1.5 hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-zinc-700 shadow-md group-hover/tip:block dark:border-white/[0.1] dark:bg-[#18181B] dark:text-zinc-200">
              New folder
            </span>
          </button>
        </div>
      </motion.div>

      {menu &&
        createPortal(
          <>
            <motion.div
              className="fixed inset-0 z-40"
              onClick={() => setMenu(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
              className="fixed z-50 w-52 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg shadow-black/10 dark:border-white/[0.1] dark:bg-[#141417] dark:shadow-black/50"
              style={{ left: menu.x, top: menu.y }}
            >
              <button
                type="button"
                className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                onClick={() => {
                  setMenu(null)
                  handleNewFile(node)
                  setOpen(true)
                }}
              >
                <FilePlus2 size={13} />
                New File
              </button>

              <button
                type="button"
                className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                onClick={() => {
                  setMenu(null)
                  handleNewFolder(node)
                  setOpen(true)
                }}
              >
                <FolderPlus size={13} />
                New Folder
              </button>

              <div className="my-1 h-px bg-white/[0.08]" />
              <button
                type="button"
                className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                onClick={() => {
                  setMenu(null)
                  setRenameValue(node?.name || "")
                  setRenaming(true)
                }}
              >
                <Pencil size={13} />
                Rename
              </button>

              {node.parentId != null && (
                <button
                  type="button"
                  className="mx-1 flex w-[calc(100%-8px)] items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  onClick={() => {
                    handleDeleteFile()
                    setMenu(null)
                  }}
                >
                  <Trash size={13} />
                  Delete
                </button>
              )}
            </motion.div>
          </>,
          document.body
        )}

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="ml-5 overflow-hidden border-l border-zinc-200 pl-1 dark:border-white/[0.05]"
        >
          {(node.children || []).map((child) => (
            <Folder
              key={child._id}
              projectId={projectId}
              tree={tree}
              openFile={openFile}
              reloadTree={reloadTree}
              node={child}
            />
          ))}
        </motion.div>
      )}

      {creatingFolderIn === node._id && (
        <div className="py-1 pl-1">
          <motion.input
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            autoFocus
            value={folderName}
            placeholder="Folder Name"
            className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[13px] text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            onChange={(e) => setFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleCreateFolder()
                setFolderName("")
                setCreatingFolderIn(null)
              }
              if (e.key === "Escape") {
                setFolderName("")
                setCreatingFolderIn(null)
              }
            }}
          />
        </div>
      )}

      {creatingFileIn === node._id && (
        <div className="py-1 pl-1">
          <motion.input
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            autoFocus
            value={fileName}
            placeholder="File Name"
            className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[13px] text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            onChange={(e) => setFileName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleCreateFile()
                setFileName("")
                setCreatingFileIn(null)
              }
              if (e.key === "Escape") {
                setFileName("")
                setCreatingFileIn(null)
              }
            }}
          />
        </div>
      )}

      {renaming && (
        <div className="py-1 pl-1">
          <motion.input
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            autoFocus
            value={renameValue}
            placeholder={node?.name}
            className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[13px] text-zinc-900 placeholder-zinc-400 outline-none transition-colors focus:border-blue-600 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder-zinc-500 dark:focus:border-blue-500"
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleRenameFile()
                setRenameValue("")
                setRenaming(false)
              }
              if (e.key === "Escape") {
                setRenameValue("")
                setRenaming(false)
              }
            }}
          />
        </div>
      )}
    </div>
  )
}

export default Folder
