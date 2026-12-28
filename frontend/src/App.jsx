import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  GraduationCap,
  LoaderCircle,
  LogIn,
  MessageCircle,
  Sparkles,
  Target,
  UserRoundPlus,
  Users,
  CalendarDays,
  Send,
  House,
} from 'lucide-react'
import {
  getSupabaseClient,
  isSupabaseConfigured,
  supabaseConfigurationError,
} from './lib/supabaseClient'
import {
  clearGuestCloudData,
  loadGuestProfile,
  saveGuestProfile as saveGuestProfileToCloud,
  saveLearningRoadmap,
  savePlacementAssessment,
} from './lib/supabaseData'
import './App.css'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''

const readinessAreas = [
  { key: 'skills', label: 'Skills shown in your projects', max: 40 },
  { key: 'interests', label: 'Projects connected to your interests', max: 35 },
  { key: 'projects', label: 'Public project portfolio', max: 25 },
]

const dashboardSections = [
  { id: 'home', label: 'Home', description: 'Your Campus Buddy workspace and next actions.', icon: House },
  { id: 'overview', label: 'Overview', description: 'Your career readiness snapshot and the next steps to focus on.', icon: Target },
  { id: 'learning', label: 'Personalized learning', description: 'A learning roadmap shaped around your goals, skills, and interests.', icon: BookOpen },
  { id: 'chat', label: 'Buddy chatbot', description: 'Get help finding your way around Campus Buddy.', icon: MessageCircle },
  { id: 'peers', label: 'Peer matches', description: 'Explore sample collaborators with complementary skills.', icon: Users },
  { id: 'mentors', label: 'Mentor matches', description: 'Explore sample mentors aligned with your interests.', icon: GraduationCap },
  { id: 'opportunities', label: 'Opportunities', description: 'Discover sample events and challenges related to your skills.', icon: CalendarDays },
  { id: 'placement', label: 'Placement readiness', description: 'Practice with a quick readiness quiz and mock interview.', icon: Check },
]

const interestOptions = [
  'Web Development',
  'Artificial Intelligence',
  'Data Science',
  'Cybersecurity',
  'Cloud & DevOps',
  'Mobile Apps',
  'UI/UX Design',
  'Game Development',
]

const skillOptions = [
  'Python',
  'JavaScript',
  'TypeScript',
  'Java',
  'C++',
  'React',
  'Node.js',
  'SQL',
  'Git & GitHub',
  'Frontend Development',
  'Backend Development',
  'Communication',
]

const demoPeers = [
  {
    role: 'Frontend collaborator',
    skills: ['React', 'TypeScript', 'UI/UX Design', 'Frontend Development'],
    interests: ['Web Development', 'UI/UX Design'],
    lookingFor: 'A backend-focused project partner',
  },
  {
    role: 'Backend collaborator',
    skills: ['Python', 'Node.js', 'SQL', 'Backend Development'],
    interests: ['Web Development', 'Cloud & DevOps'],
    lookingFor: 'A frontend-focused project partner',
  },
  {
    role: 'AI & data collaborator',
    skills: ['Python', 'SQL', 'Data Science'],
    interests: ['Artificial Intelligence', 'Data Science'],
    lookingFor: 'A teammate for an applied AI project',
  },
]

const demoMentors = [
  {
    role: 'Software engineering mentor',
    skills: ['Python', 'JavaScript', 'Backend Development'],
    interests: ['Web Development', 'Cloud & DevOps'],
    guidance: 'Project reviews and engineering fundamentals',
  },
  {
    role: 'AI & data mentor',
    skills: ['Python', 'SQL', 'Data Science'],
    interests: ['Artificial Intelligence', 'Data Science'],
    guidance: 'Learning paths for data and machine learning',
  },
  {
    role: 'Product & design mentor',
    skills: ['React', 'UI/UX Design', 'Communication'],
    interests: ['Web Development', 'UI/UX Design'],
    guidance: 'Portfolio feedback and product thinking',
  },
]

const demoOpportunities = [
  {
    title: 'AI for Good Hackathon',
    kind: 'Sample hackathon',
    skills: ['Python', 'Artificial Intelligence', 'Data Science'],
  },
  {
    title: 'Campus Web Innovation Sprint',
    kind: 'Sample project sprint',
    skills: ['React', 'JavaScript', 'Frontend Development', 'Web Development'],
  },
  {
    title: 'Cloud Build Challenge',
    kind: 'Sample competition',
    skills: ['Node.js', 'Backend Development', 'Cloud & DevOps'],
  },
]

const savedProfileKey = 'campus-buddy-guest-profile'

function readSavedMvp() {
  try {
    const saved = window.localStorage.getItem(savedProfileKey)
    if (!saved) return { data: null, error: '' }

    const data = JSON.parse(saved)
    if (!isSavedMvp(data)) {
      return {
        data: null,
        error: 'The saved guest profile could not be read. Start a new profile to continue.',
      }
    }
    return { data, error: '' }
  } catch {
    return {
      data: null,
      error: 'Browser storage is unavailable. Your profile will only last for this visit.',
    }
  }
}

function isSavedMvp(data) {
  return Boolean(
    data
      && typeof data.githubUsername === 'string'
      && typeof data.leetcodeUrl === 'string'
      && typeof data.linkedinUrl === 'string'
      && Array.isArray(data.interests)
      && data.interests.every((interest) => typeof interest === 'string')
      && Array.isArray(data.skills)
      && data.skills.every((skill) => typeof skill === 'string')
      && data.readiness
      && typeof data.readiness.score === 'number'
      && data.readiness.score >= 0
      && data.readiness.score <= 100
      && typeof data.readiness.level === 'string'
      && typeof data.readiness.github_username === 'string'
      && typeof data.readiness.github_url === 'string'
      && typeof data.readiness.public_repositories === 'number'
      && Array.isArray(data.readiness.languages)
      && data.readiness.languages.every((language) => typeof language === 'string')
      && Array.isArray(data.readiness.matched_skills)
      && data.readiness.matched_skills.every((skill) => typeof skill === 'string')
      && Array.isArray(data.readiness.matched_interests)
      && data.readiness.matched_interests.every((interest) => typeof interest === 'string')
      && data.readiness.breakdown
      && typeof data.readiness.breakdown === 'object'
      && readinessAreas.every((area) =>
        typeof data.readiness.breakdown[area.key] === 'number',
      )
      && Array.isArray(data.readiness.recommendations)
      && data.readiness.recommendations.every(
        (recommendation) => typeof recommendation === 'string',
      )
      && (data.targetRole === undefined || typeof data.targetRole === 'string')
      && (data.roadmap === undefined || typeof data.roadmap === 'string'),
  )
}

function matchDemoProfile(candidate, interests, skills, targetRole = '') {
  const sharedInterests = candidate.interests.filter((interest) =>
    interests.includes(interest),
  )
  const sharedSkills = candidate.skills.filter((skill) => skills.includes(skill))
  const focus = `${skills.join(' ')} ${interests.join(' ')} ${targetRole}`.toLowerCase()
  const isBackendFocused = /backend|server|api/.test(focus)
  const isFrontendFocused = /frontend|front-end|react|ui\/ux/.test(focus)
  const isComplementaryPeer = candidate.kind === 'peer'
    && ((isBackendFocused && candidate.role === 'Frontend collaborator')
      || (isFrontendFocused && candidate.role === 'Backend collaborator'))
  const score = Math.min(
    100,
    sharedInterests.length * 20 + sharedSkills.length * 15
      + (isComplementaryPeer ? 25 : 0),
  )
  const reason = isComplementaryPeer
    ? 'Their focus could complement your project role.'
    : sharedInterests.length
      ? `Shared focus: ${sharedInterests.join(', ')}.`
      : 'A sample profile to explore as you shape your interests.'
  return { ...candidate, score, reason }
}

function getRelevantOpportunities(interests, skills) {
  return demoOpportunities
    .map((opportunity) => ({
      ...opportunity,
      matchingTags: opportunity.skills.filter(
        (tag) => interests.includes(tag) || skills.includes(tag),
      ),
    }))
    .sort((first, second) => second.matchingTags.length - first.matchingTags.length)
}

function toGithubProfileUrl(input) {
  const value = input.trim()
  if (/^https?:\/\//i.test(value)) return value

  const normalizedHost = value.replace(/^www\./i, '')
  if (/^github\.com\//i.test(normalizedHost)) {
    return `https://${normalizedHost}`
  }

  return `https://github.com/${value.replace(/^@/, '')}`
}

function App() {
  const [savedState] = useState(readSavedMvp)
  const [supabaseClientReady, setSupabaseClientReady] = useState(false)
  const [supabaseClientError, setSupabaseClientError] = useState('')
  const [cloudSyncStatus, setCloudSyncStatus] = useState('idle')
  const [cloudSyncError, setCloudSyncError] = useState('')
  const [screen, setScreen] = useState(savedState.data ? 'dashboard' : 'welcome')
  const [activeDashboardSection, setActiveDashboardSection] = useState('home')
  const [entryMode, setEntryMode] = useState('login')
  const [githubUsername, setGithubUsername] = useState(savedState.data?.githubUsername ?? '')
  const [leetcodeUrl, setLeetcodeUrl] = useState(savedState.data?.leetcodeUrl ?? '')
  const [linkedinUrl, setLinkedinUrl] = useState(savedState.data?.linkedinUrl ?? '')
  const [interests, setInterests] = useState(savedState.data?.interests ?? [])
  const [skills, setSkills] = useState(savedState.data?.skills ?? [])
  const [readiness, setReadiness] = useState(savedState.data?.readiness ?? null)
  const [error, setError] = useState('')
  const [storageNotice, setStorageNotice] = useState(savedState.error)
  const [isLoading, setIsLoading] = useState(false)
  const [isRoadmapLoading, setIsRoadmapLoading] = useState(false)
  const [roadmapError, setRoadmapError] = useState('')
  const [targetRole, setTargetRole] = useState(savedState.data?.targetRole ?? '')
  const [roadmap, setRoadmap] = useState(savedState.data?.roadmap ?? '')
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', text: 'Hi! Ask me how to use Campus Buddy or what to try next.' },
  ])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [placementQuestions, setPlacementQuestions] = useState([])
  const [placementAnswers, setPlacementAnswers] = useState({})
  const [placementQuizScore, setPlacementQuizScore] = useState(null)
  const [mockInterviewQuestion] = useState(
    'Describe a project you built or would build to demonstrate the skills needed for your career goal.',
  )
  const [mockInterviewAnswer, setMockInterviewAnswer] = useState('')
  const [mockInterviewFeedback, setMockInterviewFeedback] = useState('')
  const [isPlacementLoading, setIsPlacementLoading] = useState(false)
  const peerMatches = demoPeers
    .map((candidate) => matchDemoProfile(
      { ...candidate, kind: 'peer' },
      interests,
      skills,
      targetRole,
    ))
    .sort((first, second) => second.score - first.score)
  const mentorMatches = demoMentors
    .map((candidate) => matchDemoProfile(
      { ...candidate, kind: 'mentor' },
      interests,
      skills,
      targetRole,
    ))
    .sort((first, second) => second.score - first.score)
  const opportunities = getRelevantOpportunities(interests, skills)
  const activeDashboard = dashboardSections.find(
    (section) => section.id === activeDashboardSection,
  ) ?? dashboardSections[0]

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined

    let isMounted = true
    getSupabaseClient()
      .then(async () => {
        if (!isMounted) return null
        setSupabaseClientReady(true)
        if (!savedState.data) return loadGuestProfile()

        const savedTargetRole = savedState.data.targetRole ?? ''
        await saveGuestProfileToCloud({
          readiness: savedState.data.readiness,
          interests: savedState.data.interests,
          skills: savedState.data.skills,
          targetRole: savedTargetRole,
        })
        if (savedState.data.roadmap) {
          await saveLearningRoadmap(savedTargetRole, savedState.data.roadmap)
        }
        setCloudSyncStatus('synced')
        return null
      })
      .then((profile) => {
        if (!isMounted || !profile) return
        setGithubUsername(profile.githubUsername)
        setInterests(profile.interests)
        setSkills(profile.skills)
        setReadiness(profile.readiness)
        setTargetRole(profile.targetRole)
        setRoadmap(profile.roadmap)
        setScreen('dashboard')
        setSupabaseClientError('')
        setCloudSyncStatus('synced')
        try {
          window.localStorage.setItem(savedProfileKey, JSON.stringify(profile))
        } catch {
          setStorageNotice('Could not cache your cloud profile in this browser.')
        }
      })
      .catch((syncError) => {
        if (isMounted && savedState.data) {
          setCloudSyncStatus('error')
          setCloudSyncError(`Saved profile could not be synced to Supabase: ${syncError.message}`)
        } else if (isMounted) {
          setSupabaseClientError(
            `Supabase profile could not be loaded: ${syncError.message}`,
          )
        }
      })

    return () => {
      isMounted = false
    }
  }, [savedState.data])

  function saveGuestProfile(nextReadiness, nextTargetRole = targetRole, nextRoadmap = roadmap) {
    try {
      window.localStorage.setItem(
        savedProfileKey,
        JSON.stringify({
          githubUsername,
          leetcodeUrl,
          linkedinUrl,
          interests,
          skills,
          readiness: nextReadiness,
          targetRole: nextTargetRole,
          roadmap: nextRoadmap,
        }),
      )
      setStorageNotice('')
    } catch {
      setStorageNotice('Could not save this profile in your browser. It will be lost when you leave.')
    }
  }

  async function syncGuestProfile(profileReadiness, profileTargetRole) {
    setCloudSyncStatus('syncing')
    setCloudSyncError('')
    setSupabaseClientError('')
    try {
      await saveGuestProfileToCloud({
        readiness: profileReadiness,
        interests,
        skills,
        targetRole: profileTargetRole,
      })
      setCloudSyncStatus('synced')
    } catch (syncError) {
      setCloudSyncStatus('error')
      setCloudSyncError(`Profile saved in this browser, but Supabase sync failed: ${syncError.message}`)
    }
  }

  async function syncLearningRoadmap(profileTargetRole, roadmapContent) {
    setCloudSyncStatus('syncing')
    setCloudSyncError('')
    setSupabaseClientError('')
    try {
      await saveLearningRoadmap(profileTargetRole, roadmapContent)
      setCloudSyncStatus('synced')
    } catch (syncError) {
      setCloudSyncStatus('error')
      setCloudSyncError(`Roadmap saved in this browser, but Supabase sync failed: ${syncError.message}`)
    }
  }

  function continueAsGuest(mode) {
    setEntryMode(mode)
    setError('')
    setScreen('profile')
  }

  async function handleReadinessSubmit(event) {
    event.preventDefault()
    if (!interests.length || !skills.length) {
      setError('Choose at least one career interest and one skill.')
      return
    }
    setError('')
    setIsLoading(true)

    try {
      const response = await axios.post(`${apiBaseUrl}/api/readiness`, {
        github_url: toGithubProfileUrl(githubUsername),
        leetcode_url: leetcodeUrl.trim() || null,
        interests: interests.join(', '),
        skills: skills.join(', '),
      })
      setReadiness(response.data)
      setActiveDashboardSection('home')
      setScreen('dashboard')
      const learningFocus = targetRole.trim() || interests[0]
      setTargetRole(learningFocus)
      setIsRoadmapLoading(true)
      setRoadmapError('')
      saveGuestProfile(response.data, learningFocus)
      await syncGuestProfile(response.data, learningFocus)

      try {
        const generatedRoadmap = await requestRoadmap(learningFocus, response.data)
        setRoadmap(generatedRoadmap)
        saveGuestProfile(response.data, learningFocus, generatedRoadmap)
        await syncLearningRoadmap(learningFocus, generatedRoadmap)
      } catch (roadmapRequestError) {
        setRoadmapError(getRequestError(roadmapRequestError, 'learning roadmap'))
      } finally {
        setIsRoadmapLoading(false)
      }
    } catch (requestError) {
      setError(getRequestError(requestError, 'career snapshot'))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleRoadmapSubmit(event) {
    event.preventDefault()
    setError('')
    setRoadmapError('')
    setRoadmap('')
    setIsLoading(true)

    try {
      const generatedRoadmap = await requestRoadmap(targetRole.trim())
      setRoadmap(generatedRoadmap)
      saveGuestProfile(readiness, targetRole.trim(), generatedRoadmap)
      await syncGuestProfile(readiness, targetRole.trim())
      await syncLearningRoadmap(targetRole.trim(), generatedRoadmap)
    } catch (requestError) {
      setError(getRequestError(requestError, 'learning roadmap'))
    } finally {
      setIsLoading(false)
    }
  }

  async function requestRoadmap(role, profileReadiness = readiness) {
    const response = await axios.post(`${apiBaseUrl}/api/roadmap`, {
      target_role: role,
      current_skills: skills.join(', '),
      interests: interests.join(', '),
      github_languages: profileReadiness?.languages ?? [],
      github_matched_skills: profileReadiness?.matched_skills ?? [],
      github_matched_interests: profileReadiness?.matched_interests ?? [],
      public_repositories: profileReadiness?.public_repositories ?? 0,
    })
    const generatedRoadmap = response.data?.roadmap
    if (typeof generatedRoadmap !== 'string' || !generatedRoadmap.trim()) {
      throw new Error('The API returned an empty roadmap. Please try again.')
    }
    return generatedRoadmap
  }

  async function handleChatSubmit(event) {
    event.preventDefault()
    const question = chatInput.trim()
    if (!question) return

    setChatInput('')
    setChatMessages((messages) => [...messages, { role: 'user', text: question }])
    setIsChatLoading(true)

    try {
      const response = await axios.post(`${apiBaseUrl}/api/chat`, {
        question,
        interests: interests.join(', '),
        skills: skills.join(', '),
        target_role: targetRole,
        readiness_level: readiness.level,
      })
      if (typeof response.data?.answer !== 'string' || !response.data.answer.trim()) {
        throw new Error('The assistant returned an empty response. Please try again.')
      }
      setChatMessages((messages) => [
        ...messages,
        { role: 'assistant', text: response.data.answer },
      ])
    } catch (requestError) {
      setChatMessages((messages) => [
        ...messages,
        { role: 'assistant', text: getRequestError(requestError, 'chat response') },
      ])
    } finally {
      setIsChatLoading(false)
    }
  }

  async function openPlacementDashboard() {
    setActiveDashboardSection('placement')
    if (placementQuestions.length) return

    setIsPlacementLoading(true)
    try {
      const response = await axios.post(`${apiBaseUrl}/api/placement/quiz`, {
        target_role: targetRole,
        skills: skills.join(', '),
        interests: interests.join(', '),
      })
      if (!Array.isArray(response.data?.questions)) {
        throw new Error('The placement quiz returned an unexpected response.')
      }
      setPlacementQuestions(response.data.questions)
    } catch (placementError) {
      setCloudSyncError(getRequestError(placementError, 'placement quiz'))
    } finally {
      setIsPlacementLoading(false)
    }
  }

  async function handlePlacementQuizSubmit(event) {
    event.preventDefault()
    if (placementQuestions.some((question) => placementAnswers[question.id] === undefined)) {
      setError('Answer all placement quiz questions before submitting.')
      return
    }

    const correctAnswers = placementQuestions.filter(
      (question) => placementAnswers[question.id] === question.answer,
    ).length
    const score = Math.round((correctAnswers / placementQuestions.length) * 100)
    setPlacementQuizScore(score)
    setError('')

    try {
      await savePlacementAssessment({
        targetRole,
        quizScore: score,
        quizAnswers: placementQuestions.map((question) => ({
          questionId: question.id,
          selected: placementAnswers[question.id],
          correct: question.answer,
        })),
        mockQuestion: mockInterviewQuestion,
        mockAnswer: mockInterviewAnswer,
        mockFeedback: mockInterviewFeedback,
      })
      setCloudSyncStatus('synced')
    } catch (assessmentError) {
      setCloudSyncStatus('error')
      setCloudSyncError(`Quiz result saved locally, but Supabase sync failed: ${assessmentError.message}`)
    }
  }

  async function handleMockInterviewSubmit(event) {
    event.preventDefault()
    if (!mockInterviewAnswer.trim()) {
      setError('Add an answer before requesting mock-interview feedback.')
      return
    }

    setIsPlacementLoading(true)
    setError('')
    try {
      const response = await axios.post(`${apiBaseUrl}/api/placement/mock-interview`, {
        target_role: targetRole || interests[0] || 'Campus Buddy placement goal',
        skills: skills.join(', '),
        question: mockInterviewQuestion,
        answer: mockInterviewAnswer,
      })
      if (typeof response.data?.feedback !== 'string') {
        throw new Error('The mock interview returned an unexpected response.')
      }
      setMockInterviewFeedback(response.data.feedback)

      await savePlacementAssessment({
        targetRole,
        quizScore: placementQuizScore ?? 0,
        quizAnswers: placementQuestions.map((question) => ({
          questionId: question.id,
          selected: placementAnswers[question.id],
          correct: question.answer,
        })),
        mockQuestion: mockInterviewQuestion,
        mockAnswer: mockInterviewAnswer,
        mockFeedback: response.data.feedback,
      })
      setCloudSyncStatus('synced')
    } catch (interviewError) {
      setCloudSyncError(getRequestError(interviewError, 'mock interview'))
    } finally {
      setIsPlacementLoading(false)
    }
  }

  function startOver() {
    setScreen('welcome')
    setActiveDashboardSection('home')
    setGithubUsername('')
    setLeetcodeUrl('')
    setLinkedinUrl('')
    setInterests([])
    setSkills([])
    setReadiness(null)
    setTargetRole('')
    setRoadmap('')
    setRoadmapError('')
    setIsRoadmapLoading(false)
    setError('')
    setSupabaseClientError('')
    setCloudSyncError('')
    setCloudSyncStatus('idle')
    setPlacementQuestions([])
    setPlacementAnswers({})
    setPlacementQuizScore(null)
    setMockInterviewAnswer('')
    setMockInterviewFeedback('')
    setChatMessages([
      { role: 'assistant', text: 'Hi! Ask me how to use Campus Buddy or what to try next.' },
    ])
    try {
      window.localStorage.removeItem(savedProfileKey)
      setStorageNotice('')
    } catch {
      setStorageNotice('Could not clear this profile from browser storage.')
    }
    clearGuestCloudData()
      .then(() => setCloudSyncStatus('idle'))
      .catch((clearError) => {
        setCloudSyncStatus('error')
        setCloudSyncError(`Browser profile cleared, but Supabase data could not be deleted: ${clearError.message}`)
      })
  }

  return (
    <main className="mvp-shell">
      <header className="mvp-topbar">
        <a
          className="mvp-brand"
          href={screen === 'dashboard' ? '#dashboard' : '#home'}
          onClick={(event) => {
            event.preventDefault()
            if (screen === 'dashboard') setActiveDashboardSection('home')
            else startOver()
          }}
        >
          <span className="mvp-brand-mark"><GraduationCap size={22} /></span>
          <span>
            <strong>campus buddy</strong>
            <small>YOUR CAREER COMPANION</small>
          </span>
        </a>
        <div className="mvp-topbar-status">
          <span className="mvp-preview"><span /> MVP PREVIEW</span>
          <span
            className={`mvp-supabase-status${supabaseClientReady && cloudSyncStatus !== 'error' ? ' configured' : ''}${supabaseClientError || cloudSyncError ? ' error' : ''}`}
            title={supabaseClientError || cloudSyncError || supabaseConfigurationError || 'Supabase is configured; profile and roadmap data sync after setup.'}
          >
            <span />
            {supabaseClientError || cloudSyncError
              ? 'SUPABASE ERROR'
              : !isSupabaseConfigured
                ? 'SUPABASE SETUP'
                : cloudSyncStatus === 'syncing'
                  ? 'SYNCING DATA'
                  : cloudSyncStatus === 'synced'
                    ? 'DATA SYNCED'
                    : supabaseClientReady
                      ? 'SUPABASE CLIENT READY'
                      : 'SUPABASE CLIENT LOADING'}
          </span>
        </div>
      </header>

      {(supabaseClientError || cloudSyncError) && (
        <p className="mvp-storage-notice" role="alert">
          {cloudSyncError || supabaseClientError}
        </p>
      )}

      {screen === 'welcome' && (
        <section className="mvp-welcome mvp-panel" id="home">
          <div className="mvp-welcome-art">
            <span className="mvp-art-orbit mvp-art-orbit-one" />
            <span className="mvp-art-orbit mvp-art-orbit-two" />
            <span className="mvp-art-icon"><Target size={38} /></span>
            <span className="mvp-art-spark mvp-art-spark-one"><Sparkles size={17} /></span>
            <span className="mvp-art-spark mvp-art-spark-two"><Code2 size={16} /></span>
            <div className="mvp-art-caption">
              <span className="mvp-art-caption-icon"><Check size={14} /></span>
              Your next step starts here
            </div>
          </div>
          <div className="mvp-welcome-copy">
            <span className="mvp-eyebrow"><span /> A LITTLE CLARITY GOES A LONG WAY</span>
            <h1>Your career path should feel like <span>yours.</span></h1>
            <p>
              Get an honest first look at your career readiness. We’ll compare
              what you’re interested in and what you know with the work on your
              GitHub.
            </p>
            <div className="mvp-benefit-list">
              <span><Check size={15} /> No password or account setup</span>
              <span><Check size={15} /> A short, personalized readiness snapshot</span>
              <span><Check size={15} /> GitHub is required; LeetCode is optional</span>
            </div>
            <div className="mvp-auth-actions">
              <button className="mvp-primary-button" onClick={() => continueAsGuest('login')} type="button">
                <LogIn size={17} />
                Login
                <ArrowRight className="mvp-button-trailing" size={17} />
              </button>
              <button className="mvp-secondary-button" onClick={() => continueAsGuest('register')} type="button">
                <UserRoundPlus size={17} />
                Register
                <ArrowRight className="mvp-button-trailing" size={17} />
              </button>
            </div>
            <p className="mvp-guest-note">Both buttons continue as a guest for this MVP. No credentials are collected.</p>
          </div>
        </section>
      )}

      {screen === 'profile' && (
        <section className="mvp-form-layout">
          <div className="mvp-form-intro">
            <button className="mvp-back-button" onClick={() => setScreen('welcome')} type="button">
              <ArrowLeft size={15} /> Back
            </button>
            <span className="mvp-eyebrow"><span /> YOUR STARTING POINT</span>
            <h1>Let’s get to know <span>your goals.</span></h1>
            <p>
              Add your interests and skills. We’ll compare them with your
              public GitHub projects to make a first-pass readiness snapshot.
            </p>
            <p className="mvp-learning-focus-note">
              Your first selected interest starts your initial learning plan. You can change the career goal afterward.
            </p>
            <div className="mvp-step-indicator">
              <span className="mvp-step-done"><Check size={13} /></span>
              <span className="mvp-step-line" />
              <span className="mvp-step-current">02</span>
              <span className="mvp-step-copy">YOUR PROFILE</span>
            </div>
            <div className="mvp-privacy-card">
              <Code2 size={18} />
              <p>
                We only read public profile and repository information. Never
                enter your GitHub password or access token.
              </p>
            </div>
          </div>

          <form className="mvp-profile-card" onSubmit={handleReadinessSubmit}>
            <div className="mvp-card-kicker">CONTINUING AS GUEST <span>·</span> {entryMode.toUpperCase()}</div>
            <h2>Your profile links</h2>
            <p className="mvp-card-description">
              Share a few details so your snapshot reflects what you’re working toward.
            </p>

            <label htmlFor="github-username">GitHub username or profile URL <span className="mvp-required">Required</span></label>
            <div className="mvp-input-wrap">
              <Code2 size={17} />
              <input
                autoComplete="username"
                id="github-username"
                name="github_username"
                onChange={(event) => setGithubUsername(event.target.value)}
                placeholder="octocat or https://github.com/octocat"
                required
                value={githubUsername}
              />
            </div>
            <span className="mvp-field-hint">Enter a username or paste your profile URL. We only read public repositories.</span>

            <label htmlFor="leetcode-url">LeetCode profile <span className="mvp-optional">Optional</span></label>
            <div className="mvp-input-wrap">
              <Code2 size={17} />
              <input
                autoComplete="url"
                id="leetcode-url"
                name="leetcode_url"
                onChange={(event) => setLeetcodeUrl(event.target.value)}
                placeholder="https://leetcode.com/u/your-username/"
                type="url"
                value={leetcodeUrl}
              />
            </div>
            <span className="mvp-field-hint">You can skip this. LeetCode stats aren’t analyzed in this MVP.</span>

            <label htmlFor="linkedin-url">LinkedIn profile <span className="mvp-optional">Optional</span></label>
            <div className="mvp-input-wrap">
              <Code2 size={17} />
              <input
                autoComplete="url"
                id="linkedin-url"
                name="linkedin_url"
                onChange={(event) => setLinkedinUrl(event.target.value)}
                placeholder="https://www.linkedin.com/in/your-profile"
                type="url"
                value={linkedinUrl}
              />
            </div>
            <span className="mvp-field-hint">Saved as a reference only; LinkedIn isn’t analyzed in this MVP.</span>

            <p className="mvp-field-label">Career interests <span className="mvp-required">Choose at least one</span></p>
            <SelectionDropdown
              label="Choose your interests"
              onChange={setInterests}
              options={interestOptions}
              selected={interests}
            />
            <SelectedOptions options={interests} />

            <p className="mvp-field-label">Skills you have <span className="mvp-required">Choose at least one</span></p>
            <SelectionDropdown
              label="Choose your skills"
              onChange={setSkills}
              options={skillOptions}
              selected={skills}
            />
            <SelectedOptions options={skills} />

            {error && <p className="mvp-error" role="alert">{error}</p>}
            {storageNotice && <p className="mvp-storage-notice" role="status">{storageNotice}</p>}
            <button className="mvp-primary-button mvp-submit-button" disabled={isLoading} type="submit">
              {isLoading ? (
                <><LoaderCircle className="loading-icon" size={17} /> Checking your profile…</>
              ) : (
                <>See my readiness snapshot <ArrowRight className="mvp-button-trailing" size={17} /></>
              )}
            </button>
            <p className="mvp-submit-note">Your career profile and roadmap sync to your private guest account. Optional links and chat stay in this browser.</p>
          </form>
        </section>
      )}

      {screen === 'dashboard' && readiness && (
        <section className="mvp-workspace">
          <aside className="mvp-workspace-sidebar">
            <span className="mvp-sidebar-label">YOUR WORKSPACE</span>
            <nav aria-label="Dashboard sections" className="mvp-dashboard-nav">
              {dashboardSections.map((section) => {
                const SectionIcon = section.icon
                return (
                  <button
                    aria-current={activeDashboardSection === section.id ? 'page' : undefined}
                    className={`mvp-dashboard-nav-link${activeDashboardSection === section.id ? ' active' : ''}`}
                    key={section.id}
                    onClick={() => {
                      if (section.id === 'placement') openPlacementDashboard()
                      else setActiveDashboardSection(section.id)
                    }}
                    type="button"
                  >
                    <SectionIcon size={17} />
                    <span>{section.label}</span>
                  </button>
                )
              })}
            </nav>
            <div className="mvp-workspace-profile">
              <span className="mvp-sidebar-label">GUEST PROFILE</span>
              <strong>@{readiness.github_username}</strong>
              <button onClick={() => setScreen('profile')} type="button">Edit profile</button>
              <button className="mvp-clear-profile" onClick={startOver} type="button">Clear profile</button>
            </div>
          </aside>

          <div className="mvp-dashboard-content" id="dashboard">
            <header className="mvp-workspace-heading">
              <div>
                <span className="mvp-eyebrow"><span /> {activeDashboard.label.toUpperCase()}</span>
                <h1>{activeDashboardSection === 'overview' ? `Your snapshot: ${readiness.level}.` : activeDashboard.label}</h1>
                <p>{activeDashboard.description}</p>
              </div>
              <div className="mvp-readiness-chip">
                <span>READINESS</span>
                <strong>{readiness.score}<small> / 100</small></strong>
              </div>
            </header>

            {storageNotice && <p className="mvp-storage-notice" role="status">{storageNotice}</p>}

            {activeDashboardSection === 'home' && (
              <section className="mvp-home-dashboard" aria-label="Campus Buddy home">
                <div className="mvp-home-hero">
                  <div>
                    <span className="mvp-card-kicker">YOUR CAMPUS WORKSPACE</span>
                    <h2>Good to see you, <span>@{readiness.github_username}</span>.</h2>
                    <p>Continue from your latest snapshot and choose the next step that moves your career goal forward.</p>
                  </div>
                  <div className="mvp-home-readiness">
                    <span>{readiness.level}</span>
                    <strong>{readiness.score}</strong>
                    <small>READINESS / 100</small>
                  </div>
                </div>

                <div className="mvp-home-grid">
                  <button className="mvp-home-card" onClick={() => setActiveDashboardSection('overview')} type="button">
                    <span className="mvp-home-card-icon"><Target size={19} /></span>
                    <span>
                      <small>CAREER SNAPSHOT</small>
                      <strong>Review your readiness</strong>
                      <p>See skills, interests, GitHub signals, and next steps.</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  <button className="mvp-home-card" onClick={() => setActiveDashboardSection('learning')} type="button">
                    <span className="mvp-home-card-icon"><BookOpen size={19} /></span>
                    <span>
                      <small>PERSONALIZED LEARNING</small>
                      <strong>Continue your roadmap</strong>
                      <p>{roadmap ? 'Open or regenerate your learning plan.' : 'Create your four-week learning plan.'}</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  <button className="mvp-home-card" onClick={() => setActiveDashboardSection('chat')} type="button">
                    <span className="mvp-home-card-icon"><MessageCircle size={19} /></span>
                    <span>
                      <small>CAMPUS BUDDY ASSISTANT</small>
                      <strong>Ask Buddy</strong>
                      <p>Get help with any feature or next step.</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  <button className="mvp-home-card" onClick={() => setActiveDashboardSection('peers')} type="button">
                    <span className="mvp-home-card-icon"><Users size={19} /></span>
                    <span>
                      <small>PEER COMMUNITY</small>
                      <strong>Explore collaborators</strong>
                      <p>View complementary sample peer profiles.</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  <button className="mvp-home-card" onClick={() => setActiveDashboardSection('mentors')} type="button">
                    <span className="mvp-home-card-icon"><GraduationCap size={19} /></span>
                    <span>
                      <small>MENTOR GUIDANCE</small>
                      <strong>Explore mentor matches</strong>
                      <p>View sample mentors aligned to your interests.</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                  <button className="mvp-home-card" onClick={openPlacementDashboard} type="button">
                    <span className="mvp-home-card-icon"><Check size={19} /></span>
                    <span>
                      <small>PLACEMENT READINESS</small>
                      <strong>Practice and assess</strong>
                      <p>Take a quiz or review a mock-interview answer.</p>
                    </span>
                    <ArrowRight size={17} />
                  </button>
                </div>
              </section>
            )}

            {activeDashboardSection === 'overview' && (
              <>
                <div className="mvp-result-grid">
                  <article className="mvp-score-card">
                    <div
                      aria-label={`${readiness.score} out of 100 readiness signals`}
                      className="mvp-score-ring"
                      role="img"
                      style={{ '--score': `${readiness.score}%` }}
                    >
                      <div>
                        <strong>{readiness.score}</strong>
                        <span>OUT OF 100</span>
                      </div>
                    </div>
                    <span className="mvp-level-pill"><Sparkles size={14} /> {readiness.level}</span>
                    <h2>A starting point, not a verdict.</h2>
                    <p>{readiness.disclaimer}</p>
                    <a className="mvp-github-link" href={readiness.github_url} rel="noreferrer" target="_blank">
                      <Code2 size={15} /> @{readiness.github_username} <ArrowRight size={14} />
                    </a>
                  </article>

                  <article className="mvp-evidence-card">
                    <div className="mvp-result-card-title">
                      <span className="mvp-result-title-icon"><Target size={18} /></span>
                      <div>
                        <h2>What this snapshot is based on</h2>
                        <p>Three simple signals, explained up front.</p>
                      </div>
                    </div>
                    <div className="mvp-breakdown-list">
                      {readinessAreas.map((area) => (
                        <div className="mvp-breakdown-item" key={area.key}>
                          <div className="mvp-breakdown-label">
                            <span>{area.label}</span>
                            <strong>{readiness.breakdown[area.key]} / {area.max}</strong>
                          </div>
                          <div className="mvp-progress-track">
                            <span style={{ width: `${(readiness.breakdown[area.key] / area.max) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mvp-profile-facts">
                      <span><BookOpen size={15} /> {readiness.public_repositories} public repositories</span>
                      <span><Code2 size={15} /> {readiness.languages.length ? readiness.languages.join(', ') : 'No public languages detected yet'}</span>
                      <span><Check size={15} /> Optional profile links are saved locally, not analyzed</span>
                    </div>
                    {readiness.leetcode_url && (
                      <div className="mvp-leetcode-note">
                        <Check size={15} /> LeetCode link noted; its stats weren’t included in this MVP score.
                      </div>
                    )}
                  </article>
                </div>

                <div className="mvp-details-grid">
                  <article className="mvp-detail-card">
                    <h2><Check size={17} /> Skills found in your GitHub</h2>
                    <p>{readiness.matched_skills.length ? readiness.matched_skills.join(', ') : 'No direct skill matches in public repo names, descriptions, or languages yet.'}</p>
                  </article>
                  <article className="mvp-detail-card">
                    <h2><Target size={17} /> Interests reflected in projects</h2>
                    <p>{readiness.matched_interests.length ? readiness.matched_interests.join(', ') : 'Your public repositories don’t clearly mention these interests yet.'}</p>
                  </article>
                </div>

                <article className="mvp-next-card">
                  <div className="mvp-next-icon"><Sparkles size={19} /></div>
                  <div className="mvp-next-copy">
                    <span className="mvp-card-kicker">GOOD NEXT STEPS</span>
                    <h2>Small improvements add up.</h2>
                    <ul>
                      {readiness.recommendations.map((recommendation) => (
                        <li key={recommendation}><Check size={15} /> {recommendation}</li>
                      ))}
                    </ul>
                  </div>
                  <button className="mvp-secondary-button mvp-edit-button" onClick={() => setScreen('profile')} type="button">
                    Update profile <ArrowRight size={16} />
                  </button>
                </article>
                <p className="mvp-result-disclaimer">{readiness.disclaimer}</p>
              </>
            )}

            {activeDashboardSection === 'learning' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="learning-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><BookOpen size={18} /></span>
                  <div>
                    <span className="mvp-card-kicker">PERSONALIZED LEARNING</span>
                    <h2 id="learning-heading">Turn your career goal into a plan</h2>
                  </div>
                </div>
                <p className="mvp-section-description">
                  Build a four-week roadmap from your chosen goal, interests, skills, and GitHub signals.
                </p>
                <button
                  className="mvp-primary-button mvp-learning-button"
                  onClick={() => { setError(''); setActiveDashboardSection('learning'); setScreen('roadmap') }}
                  type="button"
                >
                  <Sparkles size={16} />
                  {roadmap ? 'Change goal or regenerate roadmap' : 'Set a different career goal'}
                  <ArrowRight size={16} />
                </button>
                {isRoadmapLoading && (
                  <p className="mvp-roadmap-status" role="status">
                    <LoaderCircle className="loading-icon" size={15} />
                    Creating your first learning plan from {targetRole}…
                  </p>
                )}
                {roadmapError && <p className="mvp-error" role="alert">{roadmapError}</p>}
                {roadmap && (
                  <div className="mvp-roadmap-preview">
                    <h3>Your latest roadmap</h3>
                    <pre>{roadmap}</pre>
                  </div>
                )}
              </section>
            )}

            {activeDashboardSection === 'chat' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="chat-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><MessageCircle size={18} /></span>
                  <div>
                    <span className="mvp-card-kicker">CAMPUS BUDDY ASSISTANT</span>
                    <h2 id="chat-heading">How can I help?</h2>
                  </div>
                </div>
                <ChatPanel
                  input={chatInput}
                  isLoading={isChatLoading}
                  messages={chatMessages}
                  onInputChange={setChatInput}
                  onSubmit={handleChatSubmit}
                />
              </section>
            )}

            {activeDashboardSection === 'peers' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="peers-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><Users size={18} /></span>
                  <div>
                    <span className="mvp-card-kicker">SAME WAVELENGTH</span>
                    <h2 id="peers-heading">Peer collaborators</h2>
                  </div>
                  <span className="mvp-demo-badge">DEMO DIRECTORY</span>
                </div>
                <p className="mvp-section-description">
                  Example matches highlight shared interests and complementary project roles. These aren’t real student profiles.
                </p>
                <div className="mvp-discovery-grid">
                  {peerMatches.map((candidate) => (
                    <MatchCard candidate={candidate} key={candidate.role} />
                  ))}
                </div>
              </section>
            )}

            {activeDashboardSection === 'mentors' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="mentors-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><GraduationCap size={19} /></span>
                  <div>
                    <span className="mvp-card-kicker">GUIDANCE THAT FITS</span>
                    <h2 id="mentors-heading">Mentor matches</h2>
                  </div>
                  <span className="mvp-demo-badge">DEMO DIRECTORY</span>
                </div>
                <p className="mvp-section-description">
                  Sample mentor areas are ranked against your selected interests and skills.
                </p>
                <div className="mvp-discovery-grid">
                  {mentorMatches.map((candidate) => (
                    <MatchCard candidate={candidate} key={candidate.role} />
                  ))}
                </div>
              </section>
            )}

            {activeDashboardSection === 'opportunities' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="opportunities-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><CalendarDays size={18} /></span>
                  <div>
                    <span className="mvp-card-kicker">PRACTICE IN THE REAL WORLD</span>
                    <h2 id="opportunities-heading">Opportunities for your interests</h2>
                  </div>
                  <span className="mvp-demo-badge">SAMPLE LISTINGS</span>
                </div>
                <p className="mvp-section-description">
                  These examples show how skill-based discovery will work; they aren’t live events or open registrations.
                </p>
                <div className="mvp-discovery-grid">
                  {opportunities.map((opportunity) => (
                    <OpportunityCard opportunity={opportunity} key={opportunity.title} />
                  ))}
                </div>
              </section>
            )}

            {activeDashboardSection === 'placement' && (
              <section className="mvp-dashboard-section mvp-dashboard-module" aria-labelledby="placement-heading">
                <div className="mvp-dashboard-heading">
                  <span className="mvp-dashboard-heading-icon"><Check size={18} /></span>
                  <div>
                    <span className="mvp-card-kicker">PRACTICE FOR WHAT COMES NEXT</span>
                    <h2 id="placement-heading">Placement readiness</h2>
                  </div>
                </div>
                <p className="mvp-section-description">
                  Use the short readiness quiz and a mock interview to find gaps before your next application.
                </p>

                {isPlacementLoading && placementQuestions.length === 0 && (
                  <p className="mvp-roadmap-status" role="status">
                    <LoaderCircle className="loading-icon" size={15} /> Preparing your quiz…
                  </p>
                )}

                {placementQuestions.length > 0 && (
                  <form className="mvp-placement-quiz" onSubmit={handlePlacementQuizSubmit}>
                    {placementQuestions.map((question, index) => (
                      <fieldset className="mvp-placement-question" key={question.id}>
                        <legend>
                          <span>{index + 1}</span>
                          {question.question}
                        </legend>
                        <div className="mvp-placement-options">
                          {question.options.map((option, optionIndex) => (
                            <label key={option}>
                              <input
                                checked={placementAnswers[question.id] === optionIndex}
                                name={question.id}
                                onChange={() => setPlacementAnswers((answers) => ({
                                  ...answers,
                                  [question.id]: optionIndex,
                                }))}
                                type="radio"
                              />
                              {option}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                    {error && <p className="mvp-error" role="alert">{error}</p>}
                    <div className="mvp-placement-actions">
                      <button className="mvp-primary-button" type="submit">
                        Submit readiness quiz <ArrowRight size={16} />
                      </button>
                      {placementQuizScore !== null && (
                        <strong className="mvp-placement-score">
                          {placementQuizScore}% quiz score
                        </strong>
                      )}
                    </div>
                  </form>
                )}

                <form className="mvp-mock-interview" onSubmit={handleMockInterviewSubmit}>
                  <div className="mvp-result-card-title">
                    <span className="mvp-result-title-icon"><MessageCircle size={18} /></span>
                    <div>
                      <h3>Practice interview answer</h3>
                      <p>{mockInterviewQuestion}</p>
                    </div>
                  </div>
                  <textarea
                    maxLength={4000}
                    onChange={(event) => setMockInterviewAnswer(event.target.value)}
                    placeholder="Write a clear, concise answer..."
                    value={mockInterviewAnswer}
                  />
                  {error && <p className="mvp-error" role="alert">{error}</p>}
                  <button className="mvp-secondary-button" disabled={isPlacementLoading} type="submit">
                    {isPlacementLoading ? (
                      <><LoaderCircle className="loading-icon" size={16} /> Reviewing answer…</>
                    ) : (
                      <>Get mock-interview feedback <ArrowRight size={16} /></>
                    )}
                  </button>
                  {mockInterviewFeedback && (
                    <pre className="mvp-interview-feedback">{mockInterviewFeedback}</pre>
                  )}
                </form>
              </section>
            )}
          </div>
        </section>
      )}

      {screen === 'roadmap' && (
        <section className="mvp-roadmap-layout">
          <button className="mvp-back-button" onClick={() => setScreen('dashboard')} type="button">
            <ArrowLeft size={15} /> Back to personalized learning
          </button>
          <form className="mvp-profile-card mvp-roadmap-form" onSubmit={handleRoadmapSubmit}>
            <span className="mvp-eyebrow"><span /> YOUR NEXT FOUR WEEKS</span>
            <h1>Turn your goal into <span>a plan.</span></h1>
            <p className="mvp-card-description">Gemini uses your career goal, interests, skills, and GitHub-derived signals to suggest a focused roadmap. Your GitHub profile link and username aren’t sent.</p>
            <label htmlFor="target-role">Career goal <span className="mvp-required">Required</span></label>
            <div className="mvp-input-wrap">
              <Target size={17} />
              <input
                id="target-role"
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g. Frontend developer"
                required
                value={targetRole}
              />
            </div>
            {error && <p className="mvp-error" role="alert">{error}</p>}
            <button className="mvp-primary-button mvp-submit-button" disabled={isLoading} type="submit">
              {isLoading ? <><LoaderCircle className="loading-icon" size={17} /> Building your roadmap…</> : <>Build my roadmap <ArrowRight className="mvp-button-trailing" size={17} /></>}
            </button>
            {roadmap && <pre className="mvp-roadmap-output">{roadmap}</pre>}
          </form>
        </section>
      )}

      <footer className="mvp-footer">
        <span>Campus Buddy <span>·</span> Your goals, your pace.</span>
        <span>Guest MVP <span>·</span> No account required</span>
      </footer>
    </main>
  )
}

function SelectionDropdown({ label, onChange, options, selected }) {
  function toggleOption(option) {
    onChange(
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    )
  }

  return (
    <details className="mvp-select-dropdown">
      <summary>
        <span>{selected.length ? `${selected.length} selected` : label}</span>
        <span aria-hidden="true">⌄</span>
      </summary>
      <div className="mvp-select-menu">
        {options.map((option) => (
          <label className="mvp-select-option" key={option}>
            <input
              checked={selected.includes(option)}
              onChange={() => toggleOption(option)}
              type="checkbox"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </details>
  )
}

function SelectedOptions({ options }) {
  if (!options.length) {
    return <p className="mvp-field-hint">No options selected yet.</p>
  }
  return (
    <div className="mvp-selection-chips">
      {options.map((option) => <span key={option}>{option}</span>)}
    </div>
  )
}

function MatchCard({ candidate }) {
  const detail = candidate.kind === 'peer'
    ? candidate.lookingFor
    : candidate.guidance
  return (
    <article className="mvp-match-card">
      <div className="mvp-match-card-top">
        <span className="mvp-match-avatar">
          {candidate.kind === 'peer' ? <Users size={17} /> : <GraduationCap size={18} />}
        </span>
        <span className="mvp-match-score">
          {candidate.score ? `Example fit ${candidate.score}%` : 'No direct overlap yet'}
        </span>
      </div>
      <span className="mvp-match-demo-label">SAMPLE {candidate.kind.toUpperCase()}</span>
      <h3>{candidate.role}</h3>
      <p className="mvp-match-detail">{detail}</p>
      <p className="mvp-match-reason">{candidate.reason}</p>
      <div className="mvp-match-tags">
        {[...candidate.interests, ...candidate.skills].slice(0, 4).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </article>
  )
}

function OpportunityCard({ opportunity }) {
  return (
    <article className="mvp-match-card mvp-opportunity-card">
      <div className="mvp-match-card-top">
        <span className="mvp-match-avatar"><CalendarDays size={17} /></span>
        <span className="mvp-match-score">
          {opportunity.matchingTags.length
            ? `${opportunity.matchingTags.length} profile match${opportunity.matchingTags.length === 1 ? '' : 'es'}`
            : 'Explore this example'}
        </span>
      </div>
      <span className="mvp-match-demo-label">{opportunity.kind.toUpperCase()} · DEMO</span>
      <h3>{opportunity.title}</h3>
      <p className="mvp-match-detail">Sample listing only. No real event date or registration is available.</p>
      <div className="mvp-match-tags">
        {opportunity.skills.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
      </div>
    </article>
  )
}

function ChatPanel({ input, isLoading, messages, onInputChange, onSubmit }) {
  return (
    <div className="mvp-chat-panel">
      <p className="mvp-chat-disclaimer">Ask about Campus Buddy features and how to use them. Chat messages aren’t saved.</p>
      <div aria-live="polite" className="mvp-chat-messages" role="log">
        {messages.map((message, index) => (
          <p className={`mvp-chat-message ${message.role}`} key={`${message.role}-${index}`}>
            <span>{message.role === 'assistant' ? 'Buddy' : 'You'}</span>
            {message.text}
          </p>
        ))}
        {isLoading && <p className="mvp-chat-thinking">Buddy is thinking…</p>}
      </div>
      <form className="mvp-chat-form" onSubmit={onSubmit}>
        <input
          aria-label="Ask a question about Campus Buddy"
          maxLength={1000}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder="How does readiness matching work?"
          value={input}
        />
        <button aria-label="Send question" disabled={isLoading || !input.trim()} type="submit">
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}

function getRequestError(requestError, featureName) {
  if (axios.isAxiosError(requestError)) {
    const detail = requestError.response?.data?.detail
    return typeof detail === 'string'
      ? detail
      : requestError.response
        ? `Campus Buddy could not create your ${featureName}. Please try again.`
        : 'Could not reach the Campus Buddy API. Check your connection and try again.'
  }
  return requestError instanceof Error
    ? requestError.message
    : `Something went wrong while creating your ${featureName}.`
}

export default App
