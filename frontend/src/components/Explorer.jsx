import { FolderTree, RefreshCcw } from "lucide-react"
import Folder from "./Folder"

function Explorer({ projectId, tree = [], reloadTree, openFile }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-zinc-50/70 transition-colors duration-200 dark:bg-[#111113]">
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b border-zinc-200 px-3 dark:border-white/[0.08]">
        <span className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
          Explorer
        </span>

        <button
          type="button"
          onClick={reloadTree}
          className="group/tip relative rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-100"
          title="Refresh explorer"
          aria-label="Refresh explorer"
        >
          <RefreshCcw size={13} strokeWidth={1.75} />
          <span className="pointer-events-none absolute top-full right-0 z-50 mt-1.5 hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-zinc-700 shadow-md group-hover/tip:block dark:border-white/[0.1] dark:bg-[#18181B] dark:text-zinc-200">
            Refresh
          </span>
        </button>
      </div>

      <div
        className="w-full flex-1 overflow-y-auto px-1 py-2"
        style={{
          scrollbarWidth: "thin",
        }}
      >
        {!tree || tree.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
            <FolderTree size={22} className="text-zinc-400 dark:text-zinc-700" />
            <span className="text-[12px] text-zinc-500 dark:text-zinc-600">
              Empty workspace
            </span>
          </div>
        ) : (
          tree.map((node) => (
            <Folder
              key={node._id}
              projectId={projectId}
              node={node}
              tree={tree}
              reloadTree={reloadTree}
              openFile={openFile}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default Explorer
