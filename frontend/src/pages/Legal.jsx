import { Link } from 'react-router'
import useTitle from '../lib/useTitle.js'
import styles from './Document.module.css'

const UPDATED = '6 December 2026'

export function Privacy() {
  useTitle('Privacy notice')
  return (
    <div className={styles.page}>
      <article className={styles.sheet}>
        <p className="kicker">Last updated {UPDATED}</p>
        <h1>Privacy notice</h1>
        <p>This site is a student project. Reading it needs no account and collects nothing about you. This notice covers what we keep when you choose to sign in, answer a survey or share your location.</p>

        <h2>If you sign in</h2>
        <ul>
          <li><strong>Your mobile number</strong>, to recognise you when you return.</li>
          <li><strong>Your name and native place</strong> (district, and optionally town and a heritage place near your home), to build your profile.</li>
          <li><strong>When you joined and last signed in.</strong></li>
        </ul>
        <p>Your profile is visible only to you. The administrator sees totals, such as how many members come from each district, never a list of names or numbers. We do not sell or share your details with anyone.</p>
        <p>While the site is in testing, no text message is sent: every number signs in with a shared test code. Please do not rely on the test version to protect anything private.</p>

        <h2>Staying signed in</h2>
        <p>Signing in stores a random session key in your browser for up to 30 days. Only a scrambled (hashed) copy of it is kept on our server. Signing out deletes both.</p>

        <h2>Your location</h2>
        <p>If you use “Near me”, your position is used inside your browser to sort places by distance. It is never sent to our server.</p>

        <h2>Visit counts</h2>
        <p>Each visit adds one to that day&rsquo;s total, and each place page adds one to that place&rsquo;s total. Nothing about who visited is stored.</p>

        <h2>Surveys</h2>
        <p>Survey answers are stored without your name or number. The network address of a submission is held briefly in memory to stop floods, and is forgotten when the server restarts.</p>

        <h2>Other services</h2>
        <p>Photographs load from Wikimedia Commons and map tiles from OpenStreetMap. Those services see your network address when your browser fetches them, under their own privacy policies.</p>

        <h2>Your choices</h2>
        <p>You can change your profile at any time from <Link to="/profile">your profile</Link>. To have your account removed, ask the site administrator and we will delete it.</p>
      </article>
    </div>
  )
}

export function Terms() {
  useTitle('Terms of use')
  return (
    <div className={styles.page}>
      <article className={styles.sheet}>
        <p className="kicker">Last updated {UPDATED}</p>
        <h1>Terms of use</h1>
        <p>Karnataka Heritage is a free, non-commercial student project made for learning about the historical places of Karnataka. By using it you accept these terms.</p>

        <h2>The information</h2>
        <p>Text and photographs come from open sources, credited on each page. We check them with care, but they may contain mistakes or be out of date. Opening hours, fees and access change: confirm with the authority that runs a place before you travel. Distances are straight lines, not road routes.</p>

        <h2>Reusing content</h2>
        <p>Text quoted from Wikipedia is under CC BY-SA 4.0. Each photograph keeps its own licence, shown beside it. Credit the original authors when you reuse them.</p>

        <h2>Your account</h2>
        <ul>
          <li>Use your own mobile number and your real name.</li>
          <li>Keep your device secure: anyone using your signed-in browser can see your profile.</li>
          <li>The site is in testing. Accounts may be reset while it is being built.</li>
        </ul>

        <h2>Visiting places</h2>
        <p>Respect protected monuments: do not climb, mark or remove anything, and follow the rules of the Archaeological Survey of India, the state department and temple authorities. Some sites involve steep climbs; take care.</p>

        <h2>No warranty</h2>
        <p>The site is offered as it is, without any promise that it is complete, accurate or always available. The project team is not responsible for loss or harm that comes from relying on it.</p>

        <p className={styles.note}>See also the <Link to="/privacy">privacy notice</Link>.</p>
      </article>
    </div>
  )
}
