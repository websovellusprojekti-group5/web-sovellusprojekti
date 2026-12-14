export default function GroupNavigation({
    group,
    activeView,
    editing,
    busy,
    onChangeView,
    onEdit,
    onDelete,
    onLeave
}) {
    return (
        <nav className="group-view-buttons" aria-label="Ryhmän näkymä">
            <button
                type="button"
                aria-pressed={activeView === 'details' && !editing}
                disabled={busy}
                onClick={() => onChangeView('details')}
            >
                Ryhmän etusivu
            </button>

            <button
                type="button"
                aria-pressed={activeView === 'reviews'}
                disabled={busy}
                onClick={() => onChangeView('reviews')}
            >
                Arvostelut
            </button>

            <button
                type="button"
                aria-pressed={activeView === 'recommendations'}
                disabled={busy}
                onClick={() => onChangeView('recommendations')}
            >
                Suositukset
            </button>

            {group.is_member && (
                <button
                    type="button"
                    aria-pressed={activeView === 'lists'}
                    disabled={busy}
                    onClick={() => onChangeView('lists')}
                >
                    Ryhmän listat
                </button>
            )}

            {group.membership_status === 'accepted' && (
                <button
                    type="button"
                    aria-pressed={activeView === 'chat'}
                    disabled={busy}
                    onClick={() => onChangeView('chat')}
                >
                    Chat
                </button>
            )}
            {group.can_edit && (
                <div className="group-actions">
                    <button
                        type="button"
                        aria-pressed={activeView === 'details' && editing}
                        onClick={onEdit}
                        disabled={busy}
                    >
                        Muokkaa
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        disabled={busy}
                    >
                        Poista ryhmä
                    </button>
                </div>
            )}
            {group.is_member && (
                <button
                    type="button"
                    onClick={onLeave}
                    disabled={busy}
                >
                    Poistu ryhmästä
                </button>
            )}
        </nav>
    )
}