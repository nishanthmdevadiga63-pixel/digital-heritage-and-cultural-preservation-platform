import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Explore from './pages/Explore.jsx'
import Place from './pages/Place.jsx'
import Districts from './pages/Districts.jsx'
import District from './pages/District.jsx'
import Dynasties from './pages/Dynasties.jsx'
import Dynasty from './pages/Dynasty.jsx'
import Condition from './pages/Condition.jsx'
import About from './pages/About.jsx'
import NotFound from './pages/NotFound.jsx'
import SignIn from './pages/SignIn.jsx'
import Profile from './pages/Profile.jsx'
import { Privacy, Terms } from './pages/Legal.jsx'
import IntroFilm from './components/IntroFilm.jsx'
import RequireMember from './components/RequireMember.jsx'
import Admin from './pages/Admin.jsx'

// Leaflet is only needed on the map page, so it loads when that page opens.
const MapPage = lazy(() => import('./pages/MapPage.jsx'))

export default function App() {
  return (
    <>
      <IntroFilm />
      <Routes>
        <Route element={<Layout />}>
          {/* Open to everyone: the home page, signing in, and the legal pages. */}
          <Route index element={<Home />} />
          <Route path="sign-in" element={<SignIn />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          {/* Everything else needs a member who has made a profile. */}
          <Route element={<RequireMember />}>
            <Route path="places" element={<Explore />} />
            <Route path="places/:id" element={<Place />} />
            <Route path="districts" element={<Districts />} />
            <Route path="districts/:id" element={<District />} />
            <Route path="dynasties" element={<Dynasties />} />
            <Route path="dynasties/:id" element={<Dynasty />} />
            <Route
              path="map"
              element={
                <Suspense fallback={<p className="status" role="status">Loading the map…</p>}>
                  <MapPage />
                </Suspense>
              }
            />
            <Route path="condition" element={<Condition />} />
            <Route path="about" element={<About />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<RequireMember adminOnly />}>
            <Route path="admin" element={<Admin />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}
