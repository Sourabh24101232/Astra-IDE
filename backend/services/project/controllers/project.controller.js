import redis from "../../../shared/redis/redis.js"
import Project from "../models/project.model.js"

const invalidateProjectCaches = async (userId) => {
  await Promise.all([
    redis.del(`projects-${userId}`),
    redis.del(`starred-projects-${userId}`),
  ])
}

export const createProject = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const { name, description } = req.body || {}
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "project name is required" })
    }

    const project = await Project.create({
      owner: userId,
      name: String(name).trim(),
      description,
    })

    await redis.del(`projects-${userId}`)

    return res.status(201).json(project)
  } catch (error) {
    return res.status(500).json({ message: `create project error ${error}` })
  }
}

export const getProjects = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const key = `projects-${userId}`
    const result = await redis.get(key)
    if (result) {
      return res.status(200).json(JSON.parse(result))
    }

    const projects = await Project.find({ owner: userId }).sort({ updatedAt: -1 })
    await redis.set(key, JSON.stringify(projects))

    return res.status(200).json(projects)
  } catch (error) {
    return res.status(500).json({ message: `get projects error ${error}` })
  }
}

export const getProjectById = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const { id } = req.params
    const project = await Project.findOne({ _id: id, owner: userId })
    if (!project) {
      return res.status(404).json({ message: "project not found" })
    }

    project.lastOpenedAt = new Date()
    await project.save()

    return res.status(200).json(project)
  } catch (error) {
    return res.status(500).json({ message: `get project by id error ${error}` })
  }
}

export const getStarredProjects = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const key = `starred-projects-${userId}`
    const result = await redis.get(key)
    if (result) {
      return res.status(200).json(JSON.parse(result))
    }

    const projects = await Project.find({
      owner: userId,
      starred: true,
    }).sort({ updatedAt: -1 })

    await redis.set(key, JSON.stringify(projects))

    return res.status(200).json(projects)
  } catch (error) {
    return res.status(500).json({ message: `get starred projects error ${error}` })
  }
}

export const updateProject = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const { name, description } = req.body || {}
    const project = await Project.findOne({ _id: id, owner: userId })
    if (!project) {
      return res.status(404).json({ message: "project not found" })
    }

    if (name !== undefined) {
      const trimmedName = String(name).trim()
      if (!trimmedName) {
        return res.status(400).json({ message: "project name cannot be empty" })
      }
      project.name = trimmedName
    }

    if (description !== undefined) {
      project.description = String(description).trim()
    }

    await project.save()
    await invalidateProjectCaches(userId)

    return res.status(200).json(project)
  } catch (error) {
    return res.status(500).json({ message: `update project error ${error}` })
  }
}

export const toggleStar = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const project = await Project.findOne({ _id: id, owner: userId })
    if (!project) {
      return res.status(404).json({ message: "project not found" })
    }

    project.starred = !project.starred
    await project.save()
    await invalidateProjectCaches(userId)

    return res.status(200).json(project)
  } catch (error) {
    return res.status(500).json({ message: `toggle star error ${error}` })
  }
}

export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.headers["x-user-id"]
    if (!userId) {
      return res.status(401).json({ message: "userid is required" })
    }

    const project = await Project.findOneAndDelete({ _id: id, owner: userId })
    if (!project) {
      return res.status(404).json({ message: "project not found" })
    }

    await invalidateProjectCaches(userId)

    const fileServiceUrl = process.env.FILE_SERVICE_URL
    if (fileServiceUrl) {
      try {
        await fetch(`${fileServiceUrl}/project/${id}`, {
          method: "DELETE",
          headers: {
            "x-user-id": String(userId),
            "x-internal-secret": process.env.INTERNAL_SERVICE_SECRET || "",
          },
        })
      } catch (cascadeError) {
        console.warn("cascade delete files failed:", cascadeError.message)
      }
    }

    return res.status(200).json(project)
  } catch (error) {
    return res.status(500).json({ message: `project delete error ${error}` })
  }
}
