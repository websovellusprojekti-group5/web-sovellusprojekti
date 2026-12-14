import './App.css'
import { Routes, Route } from 'react-router'
import Home from './pages/Home'
import Movies from './pages/Movies'
import Search from './pages/Search'
import Header from './components/Header/Header'
import Footer from './components/Footer/Footer'
import Register from './pages/Register'
import Login from './pages/Login'
import Groups from './pages/Groups'
import MovieDetails from './pages/MovieDetails'
import Profile from './pages/Profile'
import ProfileLists from './pages/ProfileLists'
import ProfileReviews from './pages/ProfileReviews'
import CreateGroup from './pages/CreateGroup'
import ProtectedRoute from './auth/ProtectedRoute'
import GroupDetails from './pages/GroupDetails'
import PublicGroups from './pages/PublicGroups'
import NotFound from './pages/NotFound'
import Settings from './pages/Settings'
import SharedList from './pages/SharedList'
import GroupInvite from './pages/GroupInvite'
function App() {

  return (
    <>
      <Header />
      <main className="app-main" id="main-content" tabIndex={-1}>
        <Routes>
          <Route
            path="/"
            exact
            element={<Home />}
          />
          <Route
            path="/movies"
            exact
            element={<Movies />}
          />
          <Route
            path="/movies/:id"
            element={<MovieDetails />}
          />
          <Route
            path="/search"
            element={<Search />}
          />
          <Route
            path="/register"
            exact
            element={<Register />}
          />
          <Route
            path="/login"
            exact
            element={<Login />}
          />
          <Route
            path="/lists/shared/:token"
            element={<SharedList />}
          />
          <Route
            path="/group-invites/:token"
            element={<GroupInvite />}
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/groups/new" element={<CreateGroup />} />
            <Route path="/groups/public" element={<PublicGroups />} />
            <Route path="/groups/:id" element={<GroupDetails />} />
            <Route path="/users/:userId/lists" element={<ProfileLists />} />
            <Route path="/users/:userId/reviews" element={<ProfileReviews />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default App
