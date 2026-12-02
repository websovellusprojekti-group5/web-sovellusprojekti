import React from 'react'
import AccountDetails from '../components/Settings/AccountDetails'
import ChangePassword from '../components/Settings/ChangePassword'
import DeleteAccount from '../components/Settings/DeleteAccount'
export default function Settings() {
  return (
    <div className="Settings-page">
        <h1>Asetukset</h1>
        <AccountDetails/>
        <ChangePassword/>
        <DeleteAccount/>
    </div>
  )
}
