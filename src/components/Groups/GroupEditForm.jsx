export default function GroupEditForm({
    name,
    description,
    onNameChange,
    onDescriptionChange,
    onSave,
    onCancel,
    busy
}) {
    return (
        <form onSubmit={onSave}>
            <label>
                Ryhmän nimi
                <input
                    value={name}
                    onChange={event => onNameChange(event.target.value)}
                    maxLength={50}
                    required
                    disabled={busy}
                />
            </label>

            <label>
                Kuvaus
                <textarea
                    value={description}
                    onChange={event => onDescriptionChange(event.target.value)}
                    rows={4}
                    disabled={busy}
                />
            </label>

            <div className="group-actions">
                <button type="submit" disabled={busy}>
                    Tallenna
                </button>

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={busy}
                >
                    Peruuta
                </button>
            </div>
        </form>
    )
}