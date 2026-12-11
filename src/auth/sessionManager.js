// Coordinates session requests within one browser tab.
export function createSessionManager(request, setUser) {
    let version = 0
    let sessionRequest = null
    let refreshRequest = null
    let changing = false

    function invalidate() {
        version += 1
        sessionRequest = null
    }

    function clearSession() {
        invalidate()
        setUser(null)
    }

    function checkSession() {
        if (changing) return Promise.resolve(null)
        if (sessionRequest) return sessionRequest

        const currentVersion = version
        sessionRequest = (async () => {
            try {
                const data = await request('/auth/me', { notifyUnauthorized: false })
                if (currentVersion !== version) return null
                setUser(data.user)
                return data.user
            } catch (error) {
                if (currentVersion !== version) return null
                if (error.status === 401) {
                    setUser(null)
                    return null
                }
                throw error
            } finally {
                if (currentVersion === version) sessionRequest = null
            }
        })()
        return sessionRequest
    }

    function refreshSession() {
        if (changing) return Promise.resolve(false)
        if (refreshRequest) return refreshRequest

        const currentVersion = version
        refreshRequest = (async () => {
            try {
                await request('/auth/refresh', {
                    method: 'POST', notifyUnauthorized: false
                })
                return currentVersion === version
            } catch (error) {
                if (currentVersion === version &&
                    error.status === 401 && error.code === 'SESSION_INVALID') {
                    clearSession()
                }
                throw error
            } finally {
                refreshRequest = null
            }
        })()
        return refreshRequest
    }

    async function changeSession(path, options, userFromResponse = false) {
        if (changing) {
            const error = new Error('Session change already in progress')
            error.code = 'SESSION_CHANGE_IN_PROGRESS'
            throw error
        }
        changing = true
        invalidate()
        try {
            // Wait for the refresh cookie response before replacing/removing it.
            // Aborting fetch would not guarantee cancellation on the server.
            if (refreshRequest) await refreshRequest.catch(() => {})
            const data = await request(path, {
                ...options, notifyUnauthorized: false
            })
            invalidate()
            setUser(userFromResponse ? data.user : null)
            return data
        } catch (error) {
            if (error.status === 401 && error.code === 'SESSION_INVALID') {
                clearSession()
            }
            throw error
        } finally {
            changing = false
        }
    }

    return { checkSession, refreshSession, changeSession, clearSession }
}
