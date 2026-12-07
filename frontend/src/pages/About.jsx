import { useCatalogue } from '../data/CatalogueContext.jsx'
import useTitle from '../lib/useTitle.js'
import styles from './Document.module.css'

const QUESTIONS = [
  ['Where does the information come from?', 'Each place page is built from the Wikipedia article named under its Sources, with the exact revision that was read. Photographs come from Wikimedia Commons under open licences, and each one names its author and licence where it appears. Coordinates come from Wikipedia or Wikidata. Condition notes come only from our own field visits.'],
  ['Why do some pages have fewer sections?', 'A section appears only when an open source describes it. Nothing is guessed, so a place with little published information has a shorter page, and places with no openly licensed photograph are not listed.'],
  ['Why are opening hours marked as unconfirmed?', 'Timings and ticket prices change and differ between websites. They stay marked unconfirmed until checked with the authority that runs the place.'],
  ['What does “Earliest date in sources” mean?', 'It is the earliest date the source gives in its history of the place. It may be the date of a first inscription or an earlier settlement rather than of the building you see today; the history timeline shows the context.'],
  ['How is protection status decided?', 'A place is shown as protected by the Archaeological Survey of India only when its source says so. UNESCO status follows the World Heritage List. Otherwise the page says protection is not stated, which does not mean the place is unprotected.'],
  ['How are distances worked out?', 'Distances are straight lines between coordinates. Roads are longer, so check travel times before you set out. Your own position, if you share it, never leaves your browser.'],
  ['Can I reuse the text?', 'Text quoted from Wikipedia is under CC BY-SA 4.0 and each photograph has its own licence, shown with it. Credit the original authors when you reuse them.'],
]

const REFERENCES = [
  ['United Nations, Sustainable Development Goal 11', 'https://sdgs.un.org/goals/goal11'],
  ['Karnataka Tourism, Heritage, History and Culture', 'https://karnatakatourism.org/en/experiences/heritage-history/'],
  ['UNESCO World Heritage List', 'https://whc.unesco.org/en/list/'],
  ['Archaeological Survey of India', 'https://asi.nic.in/'],
  ['OpenStreetMap', 'https://www.openstreetmap.org/'],
  ['Wikipedia', 'https://en.wikipedia.org/'],
  ['Wikimedia Commons', 'https://commons.wikimedia.org/'],
  ['Wikidata', 'https://www.wikidata.org/'],
]

export default function About() {
  useTitle('About')
  const { stats } = useCatalogue()
  return (
    <div className={styles.page}>
      <article className={styles.sheet}>
        <h1>About this project</h1>
        <p>Karnataka has many forts, temples, palaces and hills of historical value, but information about them is scattered, and lesser-known places receive little attention. This platform brings their history, culture, photographs, location and observed condition together.</p>
        <p>It supports Sustainable Development Goal 11, Sustainable Cities and Communities, and in particular Target 11.4 on protecting cultural and natural heritage.</p>

        {stats && (
          <p className={styles.figures}>
            <span><strong>{stats.places}</strong> places</span>
            <span><strong>{stats.districtsWithPlaces}</strong> of {stats.districts} districts</span>
            <span><strong>{stats.photographs}</strong> credited photographs</span>
            <span><strong>{stats.teamVisits}</strong> field visits</span>
          </p>
        )}

        <h2>Our objectives</h2>
        <ul>
          <li>Collect information about historical places in Karnataka from different sources.</li>
          <li>Include lesser-known heritage places along with famous ones.</li>
          <li>Understand the views of local people and visitors through a questionnaire.</li>
          <li>Create awareness about protecting monuments, culture and traditions.</li>
        </ul>

        <h2 id="questions">Questions</h2>
        <div className={styles.faq}>
          {QUESTIONS.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>

        <h2>References</h2>
        <ul>
          {REFERENCES.map(([title, url]) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>
          ))}
        </ul>
        <p>Sources for each place are listed on its own page.</p>
      </article>
    </div>
  )
}
