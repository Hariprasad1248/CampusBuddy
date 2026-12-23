import {
  getSupabaseClient,
  isSupabaseConfigured,
  supabaseConfigurationError,
} from './supabaseClient'

async function getGuestUser(client, createIfMissing) {
  const { data, error } = await client.auth.getSession()
  if (error) throw error
  if (data.session?.user) return data.session.user
  if (!createIfMissing) return null

  const { data: signInData, error: signInError } = await client.auth.signInAnonymously()
  if (signInError) {
    throw new Error(
      `Could not start a guest session. Enable anonymous sign-ins in Supabase Auth settings. ${signInError.message}`,
    )
  }
  if (!signInData.user) {
    throw new Error('Supabase did not return a user for the guest session.')
  }
  return signInData.user
}

async function requireSupabase() {
  if (!isSupabaseConfigured) throw new Error(supabaseConfigurationError)
  return getSupabaseClient()
}

export async function saveGuestProfile(profile) {
  const client = await requireSupabase()
  const user = await getGuestUser(client, true)
  const { error } = await client.from('profiles').upsert({
    user_id: user.id,
    github_username: profile.readiness.github_username,
    github_url: profile.readiness.github_url,
    interests: profile.interests,
    skills: profile.skills,
    readiness_score: profile.readiness.score,
    readiness_level: profile.readiness.level,
    readiness_breakdown: profile.readiness.breakdown,
    public_repositories: profile.readiness.public_repositories,
    analyzed_repositories: profile.readiness.analyzed_repositories,
    languages: profile.readiness.languages,
    matched_skills: profile.readiness.matched_skills,
    matched_interests: profile.readiness.matched_interests,
    recommendations: profile.readiness.recommendations,
    target_role: profile.targetRole,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })

  if (error) throw error
}

export async function saveLearningRoadmap(targetRole, roadmapContent) {
  const client = await requireSupabase()
  const user = await getGuestUser(client, true)
  const { error } = await client.from('learning_roadmaps').upsert({
    user_id: user.id,
    target_role: targetRole,
    roadmap_content: roadmapContent,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })

  if (error) throw error
}

export async function loadGuestProfile() {
  if (!isSupabaseConfigured) return null
  const client = await getSupabaseClient()
  const user = await getGuestUser(client, false)
  if (!user) return null

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()
  if (profileError) throw profileError
  if (!profile) return null

  const { data: learningPlan, error: roadmapError } = await client
    .from('learning_roadmaps')
    .select('target_role, roadmap_content')
    .eq('user_id', user.id)
    .maybeSingle()
  if (roadmapError) throw roadmapError

  return {
    githubUsername: profile.github_username,
    leetcodeUrl: '',
    linkedinUrl: '',
    interests: profile.interests,
    skills: profile.skills,
    targetRole: learningPlan?.target_role ?? profile.target_role,
    roadmap: learningPlan?.roadmap_content ?? '',
    readiness: {
      github_username: profile.github_username,
      github_url: profile.github_url,
      leetcode_url: null,
      score: profile.readiness_score,
      level: profile.readiness_level,
      public_repositories: profile.public_repositories,
      analyzed_repositories: profile.analyzed_repositories,
      languages: profile.languages,
      matched_skills: profile.matched_skills,
      matched_interests: profile.matched_interests,
      breakdown: profile.readiness_breakdown,
      recommendations: profile.recommendations,
      disclaimer: 'This is an early MVP snapshot based on your answers and public GitHub repositories. It is not a hiring or placement prediction.',
    },
  }
}

export async function clearGuestCloudData() {
  if (!isSupabaseConfigured) return
  const client = await getSupabaseClient()
  const user = await getGuestUser(client, false)
  if (!user) return

  const assessmentResult = await client
    .from('placement_assessments')
    .delete()
    .eq('user_id', user.id)
  if (assessmentResult.error) throw assessmentResult.error

  const roadmapResult = await client
    .from('learning_roadmaps')
    .delete()
    .eq('user_id', user.id)
  if (roadmapResult.error) throw roadmapResult.error

  const profileResult = await client
    .from('profiles')
    .delete()
    .eq('user_id', user.id)
  if (profileResult.error) throw profileResult.error

  const { error } = await client.auth.signOut()
  if (error) throw error
}

export async function savePlacementAssessment(assessment) {
  const client = await requireSupabase()
  const user = await getGuestUser(client, true)
  const { error } = await client.from('placement_assessments').insert({
    user_id: user.id,
    target_role: assessment.targetRole,
    quiz_score: assessment.quizScore,
    quiz_answers: assessment.quizAnswers,
    mock_interview_question: assessment.mockQuestion,
    mock_interview_answer: assessment.mockAnswer,
    mock_interview_feedback: assessment.mockFeedback,
  })
  if (error) throw error
}
