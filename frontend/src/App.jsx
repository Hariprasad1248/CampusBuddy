import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  GraduationCap,
  Lightbulb,
  LoaderCircle,
  Sparkles,
  Target,
} from 'lucide-react'
import './App.css'

const steps = [
  {
    number: '01',
    title: 'Choose a direction',
    description: 'Name the role or career you want to work toward.',
  },
  {
    number: '02',
    title: 'Bring your current skills',
    description: 'Share what you already know, from coursework or projects.',
  },
  {
    number: '03',
    title: 'Get a plan for four weeks',
    description: 'Use a focused roadmap to decide what to learn next.',
  },
]

function App() {
  const [targetRole, setTargetRole] = useState('')
  const [currentSkills, setCurrentSkills] = useState('')
  const [roadmap, setRoadmap] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const role = targetRole.trim()
    const skills = currentSkills.trim()
    if (!role || !skills) {
      setError('Add a career goal and at least one current skill to continue.')
      return
    }

    setError('')
    setRoadmap('')
    setIsLoading(true)

    try {
      const response = await axios.post("https://your-campus-buddy-backend.onrender.com/api/roadmap", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_role: role,
          current_skills: skills,
        }),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        const detail =
          typeof result?.detail === 'string' ? result.detail : null
        throw new Error(
          detail || 'Campus Buddy could not generate a roadmap. Please try again.',
        )
      }

      if (typeof result?.roadmap !== 'string' || !result.roadmap.trim()) {
        throw new Error('The API returned an empty roadmap. Please try again.')
      }

      setRoadmap(result.roadmap)
    } catch (requestError) {
      setError(
        requestError instanceof TypeError
          ? 'Could not reach the Campus Buddy API. Check that the backend is running, then try again.'
          : requestError instanceof Error
            ? requestError.message
            : 'Something went wrong while generating your roadmap.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="app-shell" id="top">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Campus Buddy home">
          <span className="brand-mark">
            <GraduationCap size={23} strokeWidth={2.2} />
          </span>
          <span>
            <strong>campus buddy</strong>
            <small>YOUR CAREER COMPANION</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <a className="nav-link" href="#top">
            <Compass size={18} />
            <span>Overview</span>
          </a>
          <a className="nav-link active" href="#roadmap">
            <BookOpen size={18} />
            <span>Roadmap builder</span>
          </a>
          <a className="nav-link" href="#how-it-works">
            <Lightbulb size={18} />
            <span>How it works</span>
          </a>
        </nav>

        <div className="sidebar-note">
          <span className="note-icon"><Sparkles size={16} /></span>
          <p>A clearer path, one step at a time.</p>
        </div>

        <div className="sidebar-footer">
          <span className="status-dot" />
          Built for your next chapter
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>MY CAMPUS</span>
            <ChevronRight size={14} />
            <strong>CAREER PLANNER</strong>
          </div>
          <div className="workspace-badge">
            <span className="workspace-avatar">CB</span>
            <span>Student workspace</span>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-section" aria-labelledby="welcome-title">
            <div className="welcome-copy">
              <span className="eyebrow"><span /> YOUR CAREER, WITH A PLAN</span>
              <h1 id="welcome-title">
                Make your next move <span>count.</span>
              </h1>
              <p>
                Tell us where you want to go. We’ll help you turn what you
                already know into a focused learning path.
              </p>
            </div>
            <div className="welcome-decoration" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="decoration-center"><Compass size={34} /></div>
              <span className="decoration-dot dot-one" />
              <span className="decoration-dot dot-two" />
            </div>
          </section>

          <section className="builder-grid" id="roadmap">
            <div className="form-card">
              <div className="card-heading">
                <span className="step-label">STEP 1 <span>·</span> YOUR DIRECTION</span>
                <span className="heading-icon"><Target size={19} /></span>
              </div>
              <h2>Where do you want to go?</h2>
              <p className="card-intro">
                Start with a goal and the skills you have today. You can refine
                your direction as you go.
              </p>

              <form onSubmit={handleSubmit}>
                <label htmlFor="target-role">Career goal</label>
                <input
                  autoComplete="off"
                  id="target-role"
                  name="target_role"
                  onChange={(event) => setTargetRole(event.target.value)}
                  placeholder="e.g. Frontend developer"
                  required
                  value={targetRole}
                />

                <label htmlFor="current-skills">Skills you have</label>
                <textarea
                  id="current-skills"
                  name="current_skills"
                  onChange={(event) => setCurrentSkills(event.target.value)}
                  placeholder="e.g. HTML, CSS, JavaScript, presentation skills"
                  required
                  rows={4}
                  value={currentSkills}
                />
                <span className="field-hint">
                  Add skills from classes, projects, or work. Separate them with
                  commas.
                </span>

                {error && <p className="form-error" role="alert">{error}</p>}

                <button className="submit-button" disabled={isLoading} type="submit">
                  {isLoading ? (
                    <>
                      <LoaderCircle className="loading-icon" size={18} />
                      Building your roadmap
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} />
                      Build my roadmap
                      <ArrowRight className="button-arrow" size={17} />
                    </>
                  )}
                </button>
                <p className="privacy-note">
                  Your goal and skills are sent to Gemini to generate your
                  personalized roadmap.
                </p>
              </form>
            </div>

            <section
              aria-busy={isLoading}
              aria-live="polite"
              className={`roadmap-card${roadmap ? ' has-roadmap' : ''}`}
              aria-labelledby="roadmap-title"
            >
              {isLoading ? (
                <div className="roadmap-placeholder">
                  <span className="placeholder-icon loading-icon">
                    <Sparkles size={21} />
                  </span>
                  <h2 id="roadmap-title">Finding your next steps</h2>
                  <p>Putting together a plan around your goal and current skills…</p>
                </div>
              ) : roadmap ? (
                <div className="roadmap-result">
                  <div className="result-topline">
                    <span className="step-label">YOUR NEXT FOUR WEEKS</span>
                    <span className="personalized-tag"><Sparkles size={13} /> PERSONALIZED</span>
                  </div>
                  <h2 id="roadmap-title">Your roadmap to {targetRole.trim()}</h2>
                  <p className="result-skills">
                    Starting with: <strong>{currentSkills.trim()}</strong>
                  </p>
                  <pre className="roadmap-text">{roadmap}</pre>
                </div>
              ) : (
                <div className="roadmap-placeholder">
                  <span className="placeholder-icon"><BookOpen size={21} /></span>
                  <span className="step-label">A PLAN THAT STARTS WITH YOU</span>
                  <h2 id="roadmap-title">Your roadmap will appear here</h2>
                  <p>
                    Share your direction and current skills to get a four-week
                    learning plan made for your next step.
                  </p>
                  <div className="placeholder-check">
                    <CheckCircle2 size={16} />
                    No two career paths are exactly alike
                  </div>
                </div>
              )}
              <div className="card-bottom-mark" aria-hidden="true">
                <span /><span /><span /><span /><span /><span /><span />
              </div>
            </section>
          </section>

          <section className="how-section" id="how-it-works">
            <div className="how-heading">
              <div>
                <span className="step-label">SMALL STEPS, REAL MOMENTUM</span>
                <h2>How your roadmap takes shape</h2>
              </div>
              <span className="how-heading-mark"><Lightbulb size={20} /></span>
            </div>
            <div className="steps-grid">
              {steps.map((step) => (
                <article className="how-step" key={step.number}>
                  <span className="step-number">{step.number}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <footer className="page-footer">
            <span>Campus Buddy <span className="footer-dot">·</span> Your goals, your pace.</span>
            <a href="#roadmap">Back to roadmap builder <ArrowRight size={14} /></a>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
