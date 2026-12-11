export async function api(path, options = {}) {
    const {
        notifyUnauthorized = true,
        ...fetchOptions
    } = options

    const response = await fetch('/api' + path, {
        ...fetchOptions,
        headers: {
            'Content-Type': 'application/json',
            ...fetchOptions.headers
        }
    })

    const data = response.status === 204
        ? null
        : await response.json()

    if (
        notifyUnauthorized &&
        response.status === 401 &&
        data?.code === 'SESSION_INVALID'
    ) {
        window.dispatchEvent(new Event('auth:unauthorized'))
    }

    if (!response.ok) {
        const error = new Error(
            data?.message || 'Pyyntö epäonnistui'
        )

        error.status = response.status
        error.code = data?.code

        throw error
    }

    return data
}