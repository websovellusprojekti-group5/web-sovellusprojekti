export default function GroupJoinRequests({
    requests,
    error,
    busy,
    onDecision
}) {
    return (
        <section>
            <h2>Liittymispyynnöt</h2>

            {error ? (
                <p role="alert">{error}</p>
            ) : requests.length === 0 ? (
                <p>Ei odottavia liittymispyyntöjä.</p>
            ) : (
                <ul>
                    {requests.map(request => (
                        <li key={request.id}>
                            <span>{request.username}</span>

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onDecision(request, 'accepted')}
                            >
                                Hyväksy
                            </button>

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => onDecision(request, 'rejected')}
                            >
                                Hylkää
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
