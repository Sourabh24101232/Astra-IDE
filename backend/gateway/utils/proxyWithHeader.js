import proxy from "express-http-proxy"

const handleProxyError = (serviceName) => (err, res, next) => {
  if (res.headersSent) {
    return next(err)
  }
  return res.status(502).json({
    message: `${serviceName} service unavailable`,
  })
}

export const createProxy = (serviceUrl, serviceName) => {
  return proxy(serviceUrl, {
    proxyErrorHandler: handleProxyError(serviceName),
  })
}

export const proxyWithHeader = (serviceUrl, serviceName) => {
  return proxy(serviceUrl, {
    proxyReqOptDecorator: (proxyReqOpts, req) => {
      if (req.user?._id) {
        proxyReqOpts.headers["x-user-id"] = String(req.user._id)
      }
      return proxyReqOpts
    },
    proxyErrorHandler: handleProxyError(serviceName),
  })
}
